/** The gates ported from tooling/prototype/: invalid fixtures, the source registry, banned words. And the file ceiling and script list. */
import assert from 'node:assert/strict';
import { globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import test from 'node:test';
import { joinParts } from '../../tooling/src/assemble.ts';
import { checkBudget, countFiles, weighOffline } from '../../tooling/src/budget.ts';
import { parseBody } from '../../tooling/src/lib/body.ts';
import { loadCorpus, parsePage } from '../../tooling/src/lib/corpus.ts';
import type { Source } from '../../tooling/src/lib/vocab.ts';
import { checkRegistry } from '../../tooling/src/validate/registry.ts';
import { checkPage } from '../../tooling/src/validate/rules.ts';
import { checkStyle } from '../../tooling/src/validate/style.ts';
import { headerRules } from '../../src/integration.ts';

const corpus = loadCorpus();

/** What each fixture breaks: the code, and words its message must contain. */
const FIXTURES: Record<string, [string, RegExp]> = {
  'mode-d-source.mdx': ['LC001', /sources\[\] cites "w3schools"/],
  'mode-d-compat-source.mdx': ['LC001', /compat row "\w+" cites "w3schools"/],
  'published-unverified.mdx': ['LC002', /licence_verified: false/],
  'unknown-tag.mdx': ['FM005', /task:not-a-real-tag/],
  'unknown-target.mdx': ['FM007', /nonexistent-runtime/],
  'no-pinned-ref.mdx': ['FM004', /pinned_ref is required/],
};
const DIR = 'tooling/prototype/fixtures/invalid';

test('every invalid fixture has an expected rejection, and the other way round', () => {
  const files = globSync(`${DIR}/*.mdx`, { cwd: corpus.root }).map((file) => basename(file));
  assert.deepEqual(files.sort(), Object.keys(FIXTURES).sort());
});
for (const [name, [code, words]] of Object.entries(FIXTURES)) {
  test(`${name} is rejected with ${code}`, () => {
    const page = parsePage(join(DIR, name), readFileSync(join(corpus.root, DIR, name), 'utf8'));
    const hits = checkPage(corpus, page).filter((f) => f.level === 'error' && f.code === code);
    assert.match(hits.map((f) => f.message).join('\n'), words);
  });
}

const VERIFIED: Partial<Source> = {
  licence_verified: true, verified_by: 'reviewer', verified_on: '2027-01-01', licence_url: 'https://example.com/licence',
  licence_claimed: 'CC-BY-4.0', attribution_required: true, attribution_text: 'By them', share_alike: false,
};
/** The messages for the `rfc` entry after a change, by level. */
const registry = (change: Partial<Source>, level = 'error') => {
  const sources = new Map([['rfc', { ...corpus.vocab.sources.get('rfc')!, ...change }]]);
  return checkRegistry({ ...corpus, vocab: { ...corpus.vocab, sources } }).filter((f) => f.level === level).map((f) => f.message).join('\n');
};

test('an unverified entry may be incomplete, a verified one may not', () => {
  assert.equal(registry({}), '');
  assert.equal(registry(VERIFIED), '');
  for (const [change, words] of [
    [{ attribution_text: null }, /no attribution_text/],
    [{ attribution_required: null }, /attribution_required is not true or false/],
    [{ share_alike: null }, /share_alike is not true or false/],
    [{ licence_url: undefined }, /without licence_url/],
    [{ verified_by: null }, /without verified_by/],
    [{ verified_on: null }, /without verified_on/],
  ] as [Partial<Source>, RegExp][]) {
    assert.match(registry({ ...VERIFIED, ...change }), words);
  }
});

test('a licence and its share-alike flag have to agree, both ways', () => {
  assert.match(registry({ ...VERIFIED, licence_claimed: 'CC-BY-SA-4.0', share_alike: false }), /means share_alike: true/);
  assert.match(registry({ ...VERIFIED, licence_claimed: 'CC0-1.0', share_alike: true }), /means share_alike: false/);
  assert.equal(registry({ ...VERIFIED, licence_claimed: 'Some-Other-Licence', share_alike: true }), '');
});

test('mode and licence are checked before anybody verifies anything', () => {
  assert.match(registry({ mode: 'B', licence_claimed: 'proprietary' }), /mode B reuses/);
  assert.match(registry({ mode: 'A', licence_claimed: 'proprietary' }, 'warning'), /second, independent source/);
  assert.equal(registry({ mode: 'A', licence_claimed: 'proprietary', second_source_required: true }, 'warning'), '');
  assert.match(registry({ notes: undefined }), /no notes/);
  assert.match(registry({ mode: 'E' as never }), /not A, B, C or D/);
});

const banned = (source: string) => checkStyle(source).filter((hit) => hit.banned).map((hit) => `${hit.line}:${hit.word}`);

test('banned words are found in prose and nowhere else', () => {
  assert.deepEqual(banned('Fine.\n\nIt simply works, a robust choice.'), ['3:simply', '3:robust']);
  assert.deepEqual(banned('---\ntitle: just\n---\n```js\nconst just = 1\n```\n`just build` {/* simply */} a just-in-time compiler'), []);
  assert.deepEqual(banned('<Steps>\n  - title: Run it\n    body: |\n      ```bash\n      just build\n      ```\n</Steps>'), []);
  assert.deepEqual(banned('<Params>\n  - name: just\n    type: robust\n    description: Just a flag.\n</Params>'), ['4:just']);
});

test('an opt-out covers the word it names, on its own line, and nothing more', () => {
  assert.deepEqual(banned('It is just <!-- allow:just --> so.'), []);
  assert.deepEqual(banned('It is just {/* allow:just */} so.'), []);
  assert.deepEqual(banned('It is just <!-- allow:simply --> so.'), ['1:just']);
  assert.deepEqual(banned('It is just\n<!-- allow:just --> so.'), ['1:just']);
  assert.deepEqual(banned('It is simply <!-- not banned --> so.'), ['1:simply']);
});

test('the documented opt-out builds, although MDX has no HTML comments', () => {
  assert.deepEqual(parseBody('It is just <!-- allow:just --> so.').problems, []);
  assert.equal(parseBody('Any other <!-- comment --> fails.').problems.length, 1);
});

test('words with an honest technical use are left to a reviewer', () => {
  assert.deepEqual(checkStyle('Evict the least recently used entry, then unlock the mutex.').map((h) => [h.word, h.banned]), [['unlock', false], ['recently', false]]);
});

test('too many files for one Cloudflare project is a budget breach', (t) => {
  const dist = mkdtempSync(join(tmpdir(), 'wefik-files-'));
  t.after(() => rmSync(dist, { recursive: true }));
  for (const file of ['index.html', 'cs/index.html', 'cs/sorting/index.html', 'csv/index.html']) {
    mkdirSync(join(dist, dirname(file)), { recursive: true });
    writeFileSync(join(dist, file), '');
  }
  assert.deepEqual(countFiles(dist, ['cs'], 4), { total: 4, parts: [['site', 2], ['cs', 2]], found: [] });
  assert.deepEqual(countFiles(dist, ['cs'], 3).found.map((finding) => finding.code), ['PB002']);
});

test('parts are joined only when each was built the way the whole will be', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'wefik-parts-'));
  t.after(() => rmSync(folder, { recursive: true }));
  const dist = join(folder, 'dist');
  const part = (name: string, preview: boolean | undefined, files: Record<string, string>) => {
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(dirname(join(folder, name, file)), { recursive: true });
      writeFileSync(join(folder, name, file), text);
    }
    if (preview !== undefined) writeFileSync(join(folder, name, 'part.json'), JSON.stringify({ preview }));
    return join(folder, name);
  };
  const site = part('site', false, { 'index.html': 'home', '_astro/a.js': '1' });
  const cs = part('cs', false, { 'cs/index.html': 'cs', '_astro/a.js': '1' });
  assert.equal(joinParts([site, cs], dist, ['cs'], false), 3);
  assert.deepEqual(globSync('**/*.{html,js,json}', { cwd: dist }).sort(), ['_astro/a.js', 'cs/index.html', 'index.html']);

  // A part that holds drafts must never end up in a production site.
  assert.throws(() => joinParts([site, part('drafts', true, { 'cs/index.html': 'cs' })], dist, ['cs'], false), /drafts was built for preview/);
  assert.throws(() => joinParts([site, cs], dist, ['cs'], true), /site was built for production/);
  assert.throws(() => joinParts([site, part('whole', undefined, { 'cs/index.html': 'cs' })], dist, ['cs'], false), /whole is not a part/);
  assert.throws(() => joinParts([site], dist, ['cs'], false), /No part contains cs/);
  assert.throws(() => joinParts([site, part('other', false, { 'cs/index.html': 'cs', '_astro/a.js': '2' })], dist, ['cs'], false), /a\.js is not the same/);
  assert.throws(() => joinParts([dist, cs], dist, ['cs'], false), /no part can be there/);
  assert.equal(readFileSync(join(site, 'index.html'), 'utf8'), 'home', 'the parts themselves are left alone');
});

test('an offline copy that has grown too large is a budget breach', (t) => {
  const dist = mkdtempSync(join(tmpdir(), 'wefik-offline-'));
  t.after(() => rmSync(dist, { recursive: true }));
  writeFileSync(join(dist, 'sw.js'), 'const PRECACHE = ["/","/a.pf_index"];');
  writeFileSync(join(dist, 'index.html'), 'a'.repeat(5000));
  writeFileSync(join(dist, 'a.pf_index'), 'b'.repeat(3000));
  const { size } = weighOffline(dist);
  assert.ok(size > 3000 && size < 3100, 'text is counted compressed, index files as they are');
  assert.deepEqual(weighOffline(dist, 3000).found.map((finding) => finding.code), ['PB004']);
});

test('a content page may run the script ADR-0012 allows, and no other', (t) => {
  const dist = mkdtempSync(join(tmpdir(), 'wefik-scripts-'));
  t.after(() => rmSync(dist, { recursive: true }));
  mkdirSync(join(dist, '_astro'));
  writeFileSync(join(dist, '_astro/StartSearch.astro_x.js'), 'import"./preact.js"');
  writeFileSync(join(dist, '_astro/preact.js'), 'export{}');
  writeFileSync(join(dist, '_astro/tracker.js'), 'export{}');
  const check = (body: string) => {
    writeFileSync(join(dist, 'index.html'), `<body data-type="reference">${body}</body>`);
    return checkBudget(dist).found.map(({ code, message }) => `${code} ${message.replace(/^.* to run /, '')}`);
  };
  const search = '<template><script type="module" src="/_astro/StartSearch.astro_x.js"></script></template>';
  assert.deepEqual(check(`${search}<script type="module">open()</script><script type="application/ld+json">{}</script>`), []);
  assert.deepEqual(check(`${search}<script>open()</script><script>track()</script>`), ['PB003 2 inline scripts']);
  assert.deepEqual(check('<script type="module" src="/_astro/tracker.js"></script>'), ['PB003 _astro/tracker.js']);
  assert.deepEqual(check('<script type="module">import("/_astro/tracker.js")</script>'), ['PB003 _astro/tracker.js']);
  // The same file outside a <template> would start the framework on every page.
  assert.deepEqual(check(search.replace(/<\/?template>/g, '')), ['PB003 _astro/StartSearch.astro_x.js, _astro/preact.js']);
});

test('vercel.json serves exactly the headers the build declares, so the two cannot drift', () => {
  // The build writes _headers for a host that reads it; Vercel reads vercel.json instead. Both must say
  // the same thing, or the site is served with weaker headers than the gates checked.
  const vercel = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));
  const fromVercel = new Map<string, Map<string, string>>(
    vercel.headers.map((rule: { source: string; headers: { key: string; value: string }[] }) => [
      // vercel.json writes a path as a regexp; _headers writes the same path as a glob.
      rule.source.replace('/(.*)', '/*').replace('(.*)', '*'),
      new Map(rule.headers.map((h) => [h.key.toLowerCase(), h.value])),
    ]),
  );
  for (const block of headerRules().trim().split('\n\n')) {
    const lines = block.split('\n');
    const path = lines[0] ?? '';
    const served = fromVercel.get(path);
    assert.ok(served, `vercel.json has no rule for ${path}`);
    for (const line of lines.slice(1)) {
      const at = line.indexOf(': ');
      const key = line.slice(0, at).trim();
      assert.equal(served.get(key.toLowerCase()), line.slice(at + 2), `${path} ${key} differs between _headers and vercel.json`);
    }
  }
});

test('header rules are a fixed set, so the corpus can grow without a host cap', () => {
  // The old design emitted one rule per page and threw past 100, which capped the site at ~95 published
  // pages on Cloudflare. The per-page X-Wefik-* values are in each .md's own frontmatter, so the rules
  // no longer carry them and the count no longer tracks the corpus.
  const rules = headerRules();
  const lines = rules.split('\n').filter((line) => line.startsWith('/'));
  assert.deepEqual(lines, ['/*', '/_astro/*', '/sw.js', '/*.md']);
  // The guarantee that matters: the output does not depend on how many pages exist.
  assert.equal(headerRules(), rules);
  assert.match(rules, /Content-Security-Policy/);
  // The markdown twin is fetchable but not indexed, so it never competes with the HTML page.
  assert.match(rules, /\/\*\.md\n(\s+.+\n)*\s+X-Robots-Tag: noindex/);
});
