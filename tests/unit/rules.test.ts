/**
 * One valid published page, then one change per rule. Each change must be rejected with that rule's
 * code, so a rule that stops working fails here rather than in a published page.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseBody } from '../../tooling/src/lib/body.ts';
import { loadCorpus, parsePage, type Corpus } from '../../tooling/src/lib/corpus.ts';
import { checkCorpus, checkPage, checkTaxonomy, type Finding } from '../../tooling/src/validate/rules.ts';

const repo = loadCorpus();
const FILE = 'content/reference/languages/javascript/builtins/array/reduce.mdx';
const NOW = '2027-01-15';

const swap = (from: string | RegExp, to: string) => (text: string) => {
  const next = text.replace(from, to);
  assert.notEqual(next, text, `the fixture no longer contains ${from}`);
  return next;
};
const chain = (...edits: ((text: string) => string)[]) => (text: string) => edits.reduce((t, edit) => edit(t), text);
/** Remove every <Example> block, so the page has no example at all. */
const stripExamples = (text: string) => {
  const next = text.replace(/<Example[\s\S]*?<\/Example>/g, 'See the parameters above.');
  assert.notEqual(next, text, 'the fixture has no <Example> to strip');
  return next;
};

/** The reference seed as it would look once a person had verified it. */
const PUBLISHED = chain(
  swap('status: draft', 'status: published'),
  swap('last_verified: null', 'last_verified: "2027-01-10"'),
  swap('verified_against: []', 'verified_against: ["node@22.9.0", "ecma262@16"]'),
  swap('verified_by: null', 'verified_by: "someone-else"'),
  swap('confidence: unverified', 'confidence: verified'),
)(repo.pages.find((page) => page.file === FILE)!.source);

/** The repository's vocabularies, with the cited licences signed off and the linked topics listed. */
function corpus(edit?: (c: Corpus) => void): Corpus {
  const vocab = { ...repo.vocab, sources: new Map(repo.vocab.sources), universes: new Map(repo.vocab.universes) };
  for (const id of ['ecma262', 'bcd']) {
    vocab.sources.set(id, { ...vocab.sources.get(id)!, licence_verified: true, verified_by: 'reviewer', verified_on: '2027-01-09', attribution_required: false, share_alike: false });
  }
  const list = (topic: string, ...names: string[]) =>
    vocab.universes.set(topic, { file: 'x', topic, source: { id: 'ecma262', pinned_ref: 'x' }, universe_size: names.length, entities: names.map((name) => ({ name, kind: 'method', tranche: 1 })) });
  list('languages/javascript/builtins/array', 'prototype.reduce', 'prototype.reduceRight', 'prototype.map');
  list('languages/python/stdlib/functools', 'reduce');
  const result: Corpus = { root: repo.root, vocab, pages: repo.pages.filter((page) => page.file !== FILE) };
  edit?.(result);
  return result;
}

function check(edit: (text: string) => string = (t) => t, setup?: (c: Corpus) => void): Finding[] {
  const c = corpus(setup);
  const page = parsePage(FILE, edit(PUBLISHED));
  c.pages.push(page);
  return checkPage(c, page, NOW);
}
const errors = (findings: Finding[]) => findings.filter((f) => f.level === 'error').map((f) => f.code);

test('a correct published page passes with nothing to report', () => {
  assert.deepEqual(check(), []);
});

const source = (id: string, change: object) => (c: Corpus) => {
  c.vocab.sources.set(id, { ...c.vocab.sources.get(id)!, ...change });
};
const SCHEMA_CASES: [string, string, (text: string) => string, ((c: Corpus) => void)?][] = [
  ['FM001', 'a required field is missing', swap(/^title: .*\n/m, '')],
  ['FM001', 'a field its type requires is missing', swap(/^entities:\n {2}- .*\n/m, '')],
  ['FM002', 'published without last_verified', swap('last_verified: "2027-01-10"', 'last_verified: null')],
  ['FM002', 'published with nothing in verified_against', swap('verified_against: ["node@22.9.0", "ecma262@16"]', 'verified_against: []')],
  ['FM002', 'published without verified_by', swap(/^verified_by: .*\n/m, '')],
  ['FM003', 'an unregistered source', swap('id: "ecma262"', 'id: "some-blog"')],
  ['FM004', 'a source without pinned_ref', swap(/^ {4}pinned_ref: .*\n/m, '')],
  ['FM005', 'an unknown tag', swap('"task:aggregation"', '"task:adding-up"')],
  ['FM006', 'an unknown topic', swap('topic: "javascript/builtins/array"', 'topic: "javascript/builtins/arrays"')],
  ['FM007', 'an unknown compat target', swap('- target: bun', '- target: bunn')],
  ['FM008', 'a version that is not valid for its target', swap('since: "3"\n      source: "bcd"\n    - target: firefox', 'since: "3.x"\n      source: "bcd"\n    - target: firefox')],
  ['FM008', 'a version a spec never had', swap('since: "5"', 'since: "4"')],
  ['FM009', 'a related entity that does not exist', swap('#prototype.map"', '#prototype.mapp"')],
  // A sentinel entity name no page will ever document, so this fixture cannot rot as real
  // functools entities get pages. With the universe deleted, entityStatus returns 'undeclared'.
  ['FM009', 'a related entity nobody has listed', swap('functools#reduce', 'functools#nonexistent_symbol'), (c) => c.vocab.universes.delete('languages/python/stdlib/functools')],
  ['FM010', 'an id that does not match its fields', swap('slug: "reduce"', 'slug: "reducer"')],
  ['FM012', 'verified in the future', swap('last_verified: "2027-01-10"', 'last_verified: "2027-02-01"')],
  ['FM012', 'verified before it was written', swap('last_verified: "2027-01-10"', 'last_verified: "2026-01-01"')],
  ['FM013', 'verified by its only author', swap('verified_by: "someone-else"', 'verified_by: "wefik-planning"')],
  ['FM014', 'replaced by nothing', swap('status: published', 'status: deprecated-page')],
  ['FM015', 'a summary that is too short', swap(/^summary: >\n(?: {2}.*\n)+/m, 'summary: "Sums."\n')],
  ['FM016', 'attribution owed but not recorded by a reproduction source', (t) => t, source('bcd', { attribution_required: true, attribution_text: null })],
  ['CV003', 'removed before it was added', swap('- target: node\n      since: "0.10.0"\n      source: "bcd"', '- target: node\n      since: "10.0.0"\n      until: "9.0.0"\n      source: "bcd"')],
  ['CV004', 'partial support without a note', swap('- target: node\n      since: "0.10.0"\n      source: "bcd"', '- target: node\n      since: "0.10.0"\n      partial: true\n      source: "bcd"')],
  ['CV005', 'a flag without a source', swap('- target: node\n      since: "0.10.0"\n      source: "bcd"', '- target: node\n      since: "0.10.0"\n      flags: ["--harmony"]')],
  ['CV006', 'a required target left out', swap(/ {4}- target: deno\n(?: {6}.*\n)+/, '')],
  ['SCHEMA', 'an unknown field', swap('difficulty: working', 'difficulty: working\nmood: good')],
  ['SCHEMA', 'an unquoted date', swap('created: "2026-12-23"', 'created: 2026-12-23')],
  ['SCHEMA', 'frontmatter that is not YAML', swap('type: reference', 'type: [reference')],
  ['LC001', 'a source that may never be cited', swap('id: "ecma262"', 'id: "w3schools"')],
  ['LC001', 'the same source hidden in a compat row', swap('source: "bcd"', 'source: "w3schools"')],
  ['LC002', 'a reproduction source whose licence nobody has read', swap('id: "ecma262"', 'id: "mdn"'), source('mdn', { licence_verified: false })],
  ['LC002', 'a compat row whose source nobody has read', (t) => t, source('bcd', { licence_verified: false })],
  ['BK001', 'a reference page without parameters', swap(/<Params>[\s\S]*?<\/Params>\n\n### [\s\S]*?<\/Params>/, 'None.')],
  ['BK002', 'broken component data', swap('  - name: initialValue', '  - nam: initialValue')],
  ['BK003', 'a skipped heading level', swap('## Errors', '#### Errors')],
  ['EX001', 'an unverified sample without a reason', swap('verify="run" target="node@22" title="Sum', 'verify="none" title="Sum')],
  ['EX002', 'a sample that names no version', swap('verify="run" target="node@22" title="Sum', 'verify="run" title="Sum')],
  ['EX003', 'a sample that needs a file the page does not have', swap('verify="run" target="node@22" title="Sum', 'verify="run" target="node@22" requires="missing.txt" title="Sum')],
  ['EX003', 'a sample that reaches for a file outside its folder', swap('verify="run" target="node@22" title="Sum', `verify="run" target="node@22" requires="${'../'.repeat(6)}package.json" title="Sum`)],
  ['EX003', 'a sample that asks for a folder', swap('verify="run" target="node@22" title="Sum', 'verify="run" target="node@22" requires=".." title="Sum')],
  ['LN001', 'a link to nowhere', swap('## Caveats', 'See [nothing](/languages/nothing/).\n\n## Caveats')],
  ['ST001', 'a banned word', swap('makes one pass', 'simply makes one pass')],
  ['BK010', 'a published reference page with no verified example', stripExamples],
];
for (const [code, what, edit, setup] of SCHEMA_CASES) {
  test(`${code} rejects ${what}`, () => {
    const found = errors(check(edit, setup));
    assert.ok(found.includes(code), `expected ${code}, got ${found.join(', ') || 'nothing'}`);
  });
}

// ADR-0017: citation is not reproduction. A Mode A source is cited as authority — the page's own text
// plus a pinned_ref (FM004) — so the reproduction gates (LC002, FM016) do not apply. Mode B/C reproduce.
test('a published page may cite an unverified Mode A source — citation is not reproduction', () => {
  assert.deepEqual(check((t) => t, source('ecma262', { licence_verified: false })), []);
});
test('a published page may not cite an unverified Mode B (adapted) source', () => {
  const found = errors(check(swap('id: "ecma262"', 'id: "mdn"'), source('mdn', { licence_verified: false })));
  assert.ok(found.includes('LC002'), `expected LC002, got ${found.join(', ') || 'nothing'}`);
});
test('a published page may not reproduce an unverified Mode C (imported-data) source', () => {
  const found = errors(check((t) => t, source('bcd', { licence_verified: false })));
  assert.ok(found.includes('LC002'), `expected LC002, got ${found.join(', ') || 'nothing'}`);
});

test('a missing field is reported once, not as part of an id the author should write', () => {
  for (const field of ['type', 'domain', 'topic', 'slug']) {
    const found = check(swap(new RegExp(`^${field}: .*$`, 'm'), `${field}: ~`));
    assert.ok(errors(found).length > 0, field);
    assert.doesNotMatch(found.map((f) => f.message).join('\n'), /null|undefined/, field);
  }
});

test('an empty requires asks for nothing', () => {
  assert.deepEqual(parseBody('```js requires=""\n1\n```').codes[0]!.requires, []);
  assert.deepEqual(parseBody('```js requires="a.txt b.txt"\n1\n```').codes[0]!.requires, ['a.txt', 'b.txt']);
});

test('UR001 rejects two pages with one URL', () => {
  const c = corpus();
  const page = parsePage(FILE, PUBLISHED);
  c.pages.push(page, parsePage(FILE.replace('reference', 'concept'), PUBLISHED.replaceAll('reference', 'concept')));
  assert.ok(errors(checkPage(c, page, NOW)).includes('UR001'));
});

test('a draft may be incomplete, but never cite a forbidden source', () => {
  const draft = swap('status: published', 'status: draft');
  const incomplete = check(chain(draft, swap(/ {4}- target: deno\n(?: {6}.*\n)+/, '')), source('bcd', { licence_verified: false }));
  assert.deepEqual(errors(incomplete), []);
  assert.deepEqual(incomplete.map((f) => f.code).sort(), ['CV006', 'LC002']);
  assert.ok(errors(check(chain(draft, swap('id: "ecma262"', 'id: "stackoverflow"')))).includes('LC001'));
});

test('a draft may defer its example (BK010 is a tracked gap, not a blocker); a published page may not', () => {
  const found = check(chain(swap('status: published', 'status: draft'), stripExamples));
  assert.deepEqual(errors(found), [], 'a draft without an example must not be blocked');
  assert.ok(found.map((f) => f.code).includes('BK010'), 'the missing example is tracked as a BK010 gap');
  assert.ok(errors(check(stripExamples)).includes('BK010'), 'a published page without an example is still rejected');
});

test('the repository itself has no errors', () => {
  assert.deepEqual(checkCorpus(repo).filter((f) => f.level === 'error'), []);
});

test('taxonomy rules reject versions, deep trees and unordered schemes', () => {
  const topic = { path: 'x', domain: 'languages', name: 'X', children: [], requiredTargets: [] };
  const codes = (key: string) => {
    const c = corpus();
    c.vocab.topics = new Map([...c.vocab.topics, [key, topic]]);
    return checkTaxonomy(c).map((f) => f.code);
  };
  assert.ok(codes('languages/python/3.12').includes('T6'));
  assert.ok(codes('languages/a/b/c/d/e').includes('T1'));
  assert.ok(codes('languages/Error Handling').includes('T4'));
  const c = corpus();
  c.vocab.targets = new Map([['posix', { ...c.vocab.targets.get('posix')!, order: [] }]]);
  assert.ok(checkTaxonomy(c).some((f) => f.code === 'CV002'));
});
