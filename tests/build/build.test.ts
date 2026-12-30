/** Real builds of a copy of the repository, to prove what a build refuses and what it leaves out. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, existsSync, globSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { loadCorpus, isPublic } from '../../tooling/src/lib/corpus.ts';
import { findRoot } from '../../tooling/src/lib/root.ts';

const root = findRoot();
const PAGE = 'content/reference/languages/javascript/builtins/array/reduce.mdx';
const URL = 'languages/javascript/builtins/array/reduce';
// reduce.mdx is now a regenerated machine page (tags: [], related: []). These tests mutate the tag and the
// related block, so each build copy is seeded with the old hand-authored form (the same frozen fixture
// rules.test.ts uses), keeping the build tests independent of content regeneration.
const SEED = join(root, 'tests/fixtures/rules-seed.mdx');
// Pagefind indexes exactly the published content pages, so searchable() in a plain build equals this count
// (the 15 machine-published Python pages this round; reduce itself stays a draft and is not counted).
const CONTENT_TYPES = new Set(['reference', 'concept', 'guide', 'recipe', 'cheatsheet', 'tutorial']);
const PUBLISHED = loadCorpus(root).pages.filter((p) => CONTENT_TYPES.has(p.data.type) && isPublic(p.data.status)).length;

function copyRepo(t: TestContext): string {
  const copy = mkdtempSync(join(tmpdir(), 'wefik-build-'));
  t.after(() => rmSync(copy, { recursive: true, force: true }));
  for (const name of ['assets', 'content', 'public', 'schemas', 'sources', 'src', 'taxonomy', 'tooling', 'astro.config.ts', 'package.json', 'tsconfig.json']) {
    cpSync(join(root, name), join(copy, name), { recursive: true, filter: (path) => !path.includes('node_modules') });
  }
  // Link the packages one by one. A link to the whole folder would share Astro's cache with this copy.
  mkdirSync(join(copy, 'node_modules'));
  for (const name of readdirSync(join(root, 'node_modules'))) {
    if (name !== '.astro' && name !== '.vite') symlinkSync(join(root, 'node_modules', name), join(copy, 'node_modules', name));
  }
  symlinkSync(join(root, 'tooling/node_modules'), join(copy, 'tooling/node_modules'));
  cpSync(SEED, join(copy, PAGE)); // seed reduce.mdx with the hand-authored form these tests edit
  return copy;
}

const edit = (file: string, ...pairs: [string | RegExp, string][]) => {
  let text = readFileSync(file, 'utf8');
  for (const [from, to] of pairs) {
    const next = text.replace(from, to);
    assert.notEqual(next, text, `${file} does not contain ${from}`);
    text = next;
  }
  writeFileSync(file, text);
};

const run = (cwd: string, command: string, args: string[], env: Record<string, string> = {}) =>
  new Promise<{ code: number | null; output: string }>((done) => {
    const child = spawn(command, args, { cwd, env: { ...process.env, WEFIK_ENV: '', ASTRO_TELEMETRY_DISABLED: '1', NO_COLOR: '1', ...env } });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('close', (code) => done({ code, output }));
  });
const build = (cwd: string, env?: Record<string, string>) => run(cwd, 'node_modules/.bin/astro', ['build'], env);

const inspect = (copy: string) => {
  const read = (file: string) => (existsSync(join(copy, 'dist', file)) ? readFileSync(join(copy, 'dist', file), 'utf8') : '');
  return { read, searchable: (): number => JSON.parse(read('pagefind/pagefind-entry.json')).languages.en?.page_count ?? 0 };
};

test('builds', { concurrency: 4 }, async (t) => {
  await Promise.all([
    t.test('a page that breaks the schema stops the build and names the rule', async (t) => {
      const copy = copyRepo(t);
      edit(join(copy, PAGE), [/^title: .*\n/m, '']);
      const { code, output } = await build(copy);
      assert.notEqual(code, 0);
      assert.match(output, /FM001: title is required/);
    }),

    t.test('a page that breaks a rule across files stops the build and names the file', async (t) => {
      const copy = copyRepo(t);
      edit(join(copy, PAGE), ['"task:aggregation"', '"task:adding-up"']);
      const { code, output } = await build(copy);
      assert.notEqual(code, 0);
      assert.match(output, /FM005 {2}content\/reference\/.*reduce\.mdx/);
    }),

    t.test('a published page reaches readers with its verification, and the drafts around it do not', async (t) => {
      const copy = copyRepo(t);
      const registry = join(copy, 'sources/registry.yaml');
      for (const id of ['ecma262', 'bcd']) {
        edit(registry, [
          new RegExp(`(\\n  ${id}:\\n[\\s\\S]*?)licence_verified: false\\n    verified_by: null\\n    verified_on: null([\\s\\S]*?)attribution_required: \\w+([\\s\\S]*?)share_alike: null`),
          '$1licence_verified: true\n    verified_by: reviewer\n    verified_on: "2026-12-23"$2attribution_required: false$3share_alike: false',
        ]);
      }
      // Its related entities are in topics nobody has listed yet, which only a draft may point at.
      edit(join(copy, PAGE), ['status: draft', 'status: published'], ['last_verified: null', 'last_verified: "2026-12-23"'], ['verified_against: []', 'verified_against: ["node@22.9.0"]'],
        ['verified_by: null', 'verified_by: "someone-else"'], ['confidence: unverified', 'confidence: verified'], [/^related:\n(?: .*\n)+/m, 'related: []\n']);
      const { code, output } = await build(copy);
      assert.equal(code, 0, output);
      const { read, searchable } = inspect(copy);
      assert.match(read(`${URL}/index.html`), /Checked 2026-12-23 against node@22\.9\.0\./);
      assert.doesNotMatch(read(`${URL}/index.html`), /noindex|Preview build/);
      // This used to be an X-Wefik-Last-Verified header, one rule per page, which capped the site at
      // ~95 published pages. The value lives in the .md's own frontmatter now, so it survives a download
      // and the header count no longer grows with the corpus (ADR-0018).
      assert.match(read(`${URL}.md`), /^last_verified: "2026-12-23"$/m);
      assert.match(read(`${URL}.md`), /^confidence: verified$/m);
      assert.match(read('sitemap.xml'), new RegExp(`${URL}/</loc><lastmod>2026-12-23`));
      // A published-but-unverified sibling is the opposite: noindex in its own <head>, and kept out of the
      // sitemap, so a search engine never sees a page no human has verified (the unverified publish tier).
      assert.match(read('languages/go/stdlib/bytes/clone/index.html'), /<meta name="robots" content="noindex"/);
      assert.doesNotMatch(read('sitemap.xml'), /go\/stdlib\/bytes\/clone/);
      assert.equal(searchable(), PUBLISHED + 1); // reduce joins the already-published corpus (on-site search is not gated by verification)
      assert.equal(read('languages/javascript/builtins/array/sum-an-array/index.html'), '');
      assert.doesNotMatch(read('sitemap.xml') + read('_headers') + read('languages/javascript/builtins/array/index.html'), /sum-an-array/);
    }),

    t.test('a page set back to draft is gone from every surface', async (t) => {
      const copy = copyRepo(t);
      const { code, output } = await build(copy);
      assert.equal(code, 0, output);
      const { read, searchable } = inspect(copy);
      assert.equal(read(`${URL}/index.html`) + read(`${URL}.md`), '');
      assert.doesNotMatch(read('sitemap.xml') + read('_headers') + read('languages/index.html') + read('sw.js'), /array\/reduce/);
      assert.equal(searchable(), PUBLISHED); // reduce (a draft) is gone; the published corpus remains
    }),
  ]);

  await t.test('builds of the parts add up to a build of the whole, byte for byte', async (t) => {
    const domains = [...loadCorpus(root).vocab.domains.keys()];
    const parts = ['', 'site', 'languages', domains.filter((domain) => domain !== 'languages').join(',')].map((shard) => ({ shard, copy: copyRepo(t) }));
    const results = await Promise.all(parts.map(({ shard, copy }) => build(copy, { WEFIK_ENV: 'preview', WEFIK_SHARD: shard })));
    for (const { code, output } of results) assert.equal(code, 0, output);

    const [whole, ...rest] = parts.map(({ copy }) => join(copy, 'dist'));
    const joined = copyRepo(t);
    const { code, output } = await run(joined, process.execPath, ['--import', 'tsx', 'tooling/src/cli.ts', 'assemble', ...rest], { WEFIK_ENV: 'preview' });
    assert.equal(code, 0, output);

    const files = (dist: string) => globSync('**/*', { cwd: dist }).filter((file) => statSync(join(dist, file)).isFile()).sort();
    assert.deepEqual(files(join(joined, 'dist')), files(whole!));
    for (const file of files(whole!)) assert.ok(readFileSync(join(whole!, file)).equals(readFileSync(join(joined, 'dist', file))), `${file} differs`);
  });
});
