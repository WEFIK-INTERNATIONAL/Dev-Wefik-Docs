/**
 * The BCD -> compat importer. Facts come from the dataset, never from recall. The mapper is faithful
 * (real targets only, scheme-valid versions) and, where BCD is non-committal (version_added true/null,
 * a version that is invalid for the target's scheme), it SKIPS AND REPORTS rather than inventing one.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  memberKey,
  bcdPath,
  supportToTargets,
  renderCompatBlock,
  spliceCompatBlock,
  mergeCompat,
  type CompatRow,
} from '../../tooling/src/compat/bcd.ts';
import { importForPage } from '../../tooling/src/compat/import-pages.ts';

// A stand-in for the real per-target scheme gate (tooling/src/compat/versions.ts isValidVersion),
// close enough to exercise the mapper's "skip an invalid version" branch.
const scheme: Record<string, RegExp> = {
  chrome: /^\d+$/, firefox: /^\d+$/, edge: /^\d+$/, ie: /^\d+$/,
  safari: /^\d+(\.\d+)*$/,
  node: /^\d+(\.\d+){0,2}$/, deno: /^\d+(\.\d+){0,2}$/, bun: /^\d+(\.\d+){0,2}$/,
};
const isValid = (t: string, v: string): boolean => scheme[t]?.test(v) ?? false;

test('memberKey strips a prototype. prefix and maps Symbol.x to @@x', () => {
  assert.equal(memberKey('from'), 'from');
  assert.equal(memberKey('prototype.reduce'), 'reduce');
  assert.equal(memberKey('Symbol.species'), '@@species');
  assert.equal(memberKey('prototype.Symbol.iterator'), '@@iterator');
  // BCD keys the legacy accessors without the dunders.
  assert.equal(memberKey('__proto__'), 'proto');
  assert.equal(memberKey('prototype.__defineGetter__'), 'defineGetter');
});

test('bcdPath builds javascript.builtins.<Class>.<member>, class root for the class itself', () => {
  assert.deepEqual(bcdPath('Array', 'prototype.reduce'), ['javascript', 'builtins', 'Array', 'reduce']);
  assert.deepEqual(bcdPath('Object', 'keys'), ['javascript', 'builtins', 'Object', 'keys']);
  assert.deepEqual(bcdPath('Array', 'Array'), ['javascript', 'builtins', 'Array']);
});

test('supportToTargets maps the modelled targets and ignores unmodelled BCD keys', () => {
  const { rows } = supportToTargets({
    chrome: { version_added: '5' },
    firefox: { version_added: '4' },
    safari: { version_added: '5' },
    nodejs: { version_added: '0.10.0' },
    deno: { version_added: '1.0' },
    bun: { version_added: '1.0.0' },
    chrome_android: { version_added: '18' },
    oculus: { version_added: '5.0' },
    webview_android: { version_added: '4.4' },
  }, isValid);
  const byTarget = Object.fromEntries(rows.map((r) => [r.target, r]));
  assert.deepEqual(Object.keys(byTarget).sort(), ['bun', 'chrome', 'deno', 'firefox', 'node', 'safari']);
  assert.equal(byTarget.node!.since, '0.10.0');
  assert.equal(byTarget.node!.source, 'bcd');
  assert.equal(byTarget.chrome!.since, '5');
});

test('version_added false is a real fact (since null); true and null are skipped, never invented', () => {
  const { rows, skipped } = supportToTargets({
    chrome: { version_added: false },
    firefox: { version_added: true },
    safari: { version_added: null },
  }, isValid);
  assert.equal(rows.find((r) => r.target === 'chrome')!.since, null);
  assert.equal(rows.find((r) => r.target === 'firefox'), undefined);
  assert.equal(rows.find((r) => r.target === 'safari'), undefined);
  assert.deepEqual(skipped.map((s) => s.target).sort(), ['firefox', 'safari']);
});

test('a version that is invalid for the target scheme is skipped, never emitted', () => {
  const { rows, skipped } = supportToTargets({ chrome: { version_added: '3.5' } }, isValid);
  assert.equal(rows.length, 0);
  assert.equal(skipped[0]!.target, 'chrome');
  assert.match(skipped[0]!.reason, /3\.5/);
});

test('a "less-than-or-equal" version keeps the number and records the imprecision in notes', () => {
  const { rows } = supportToTargets({ safari: { version_added: '\u22644' } }, isValid);
  const safari = rows.find((r) => r.target === 'safari')!;
  assert.equal(safari.since, '4');
  assert.match(safari.notes!, /or earlier/i);
});

test('an array of support statements takes the unflagged mainline', () => {
  const { rows } = supportToTargets({
    chrome: [
      { version_added: '50' },
      { version_added: '45', flags: [{ type: 'preference' }] },
    ],
  }, isValid);
  const chrome = rows.find((r) => r.target === 'chrome')!;
  assert.equal(chrome.since, '50');
  assert.equal(chrome.flags, undefined);
});

test('version_removed becomes until; partial_implementation sets partial with a note', () => {
  const { rows } = supportToTargets({
    chrome: { version_added: '10', version_removed: '40' },
    firefox: { version_added: '5', partial_implementation: true },
  }, isValid);
  assert.equal(rows.find((r) => r.target === 'chrome')!.until, '40');
  const ff = rows.find((r) => r.target === 'firefox')!;
  assert.equal(ff.partial, true);
  assert.ok(ff.notes && ff.notes.length > 0);
});

test('renderCompatBlock emits the house frontmatter style exactly', () => {
  const block = renderCompatBlock([
    { target: 'ecmascript', since: '5', source: 'ecma262' },
    { target: 'node', since: '0.10.0', source: 'bcd' },
    { target: 'chrome', since: null, source: 'bcd' },
  ]);
  assert.equal(block, `compat:
  targets:
    - target: ecmascript
      since: "5"
      source: "ecma262"
    - target: node
      since: "0.10.0"
      source: "bcd"
    - target: chrome
      since: null
      source: "bcd"
`);
});

test('spliceCompatBlock replaces only the compat block, preserving everything else', () => {
  const fm = [
    '# banner comment',
    'id: "x"',
    'compat:',
    '  targets:',
    '    - target: chrome',
    '      since: "1"',
    '      source: "bcd"',
    'related:',
    '  - relation: see_also',
  ].join('\n');
  const out = spliceCompatBlock(fm, 'compat:\n  targets:\n    - target: chrome\n      since: "5"\n      source: "bcd"\n');
  assert.equal(out, [
    '# banner comment',
    'id: "x"',
    'compat:',
    '  targets:',
    '    - target: chrome',
    '      since: "5"',
    '      source: "bcd"',
    'related:',
    '  - relation: see_also',
  ].join('\n'));
});

test('mergeCompat keeps non-bcd (spec) rows and swaps the bcd rows for the freshly imported ones', () => {
  const existing: CompatRow[] = [
    { target: 'ecmascript', since: '5', source: 'ecma262' },
    { target: 'chrome', since: '1', source: 'bcd' },
  ];
  const imported: CompatRow[] = [
    { target: 'chrome', since: '5', source: 'bcd' },
    { target: 'node', since: '0.10.0', source: 'bcd' },
  ];
  assert.deepEqual(mergeCompat(existing, imported), [
    { target: 'ecmascript', since: '5', source: 'ecma262' },
    { target: 'chrome', since: '5', source: 'bcd' },
    { target: 'node', since: '0.10.0', source: 'bcd' },
  ]);
});

test('importForPage rewrites only the compat block from BCD, keeps the spec row, preserves the body', () => {
  const bcd = {
    javascript: { builtins: { Object: { keys: { __compat: { support: {
      chrome: { version_added: '5' },
      nodejs: { version_added: '0.10.0' },
    } } } } } },
  };
  const page = [
    '---',
    'id: "reference/languages/javascript/builtins/object/keys"',
    'entities:',
    '  - "languages/javascript/builtins/object#keys"',
    'compat:',
    '  targets:',
    '    - target: ecmascript',
    '      since: "5"',
    '      source: "ecma262"',
    '    - target: chrome',
    '      since: "1"',
    '      source: "bcd"',
    'related: []',
    '---',
    '',
    'body text',
  ].join('\n');
  const { text, imported } = importForPage(page, 'languages/javascript/builtins/object#keys', bcd, isValid);
  assert.match(text, /- target: chrome\n {6}since: "5"/);
  assert.match(text, /- target: node\n {6}since: "0.10.0"/);
  assert.match(text, /- target: ecmascript\n {6}since: "5"\n {6}source: "ecma262"/);
  assert.ok(text.endsWith('\n\nbody text'));
  assert.deepEqual(imported.map((r) => r.target).sort(), ['chrome', 'node']);
});

test('importForPage leaves the page byte-for-byte unchanged and reports when BCD has no entry', () => {
  const bcd = { javascript: { builtins: { Object: {} } } };
  const page = '---\nentities:\n  - "languages/javascript/builtins/object#nope"\ncompat:\n  targets:\n    - target: ecmascript\n      since: "5"\n      source: "ecma262"\n---\nx';
  const { text, note } = importForPage(page, 'languages/javascript/builtins/object#nope', bcd, isValid);
  assert.equal(text, page);
  assert.match(note!, /no BCD entry/i);
});
