import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { findSymbols, rank, type Hit } from '../../src/lib/rank.ts';
import { generateTypes, OUTPUT } from '../../tooling/src/generate-types.ts';
import { gradePage } from '../../tooling/src/grade/grade.ts';
import { loadCorpus, parsePage } from '../../tooling/src/lib/corpus.ts';
import { ConfigError, findRoot } from '../../tooling/src/lib/root.ts';
import { checkMarkdownLinks } from '../../tooling/src/links.ts';
import { scaffold } from '../../tooling/src/new.ts';
import { parseHeaders } from '../../tooling/src/serve.ts';
import { checkPage, PAGE_TYPES } from '../../tooling/src/validate/rules.ts';

const root = findRoot();

const hit = (url: string, change: Partial<Hit> = {}): Hit => ({
  url, title: url, type: 'concept', confidence: 'verified', lifecycle: 'current', names: [], covers: [], score: 1, ...change,
});
const order = (query: string, ...hits: Hit[]) => rank(query, hits).map((h) => h.url);

test('an exact entity name outranks any amount of text relevance', () => {
  assert.deepEqual(order('Array.prototype.reduce', hit('text', { score: 90 }), hit('exact', { title: 'Array.prototype.reduce()' })), ['exact', 'text']);
  assert.deepEqual(order('deque', hit('text', { score: 90 }), hit('summary', { covers: ['deque'] }), hit('own', { names: ['deque'] })), ['own', 'summary', 'text']);
});

test('an unverified page never comes before a checked one, even on an exact name', () => {
  assert.deepEqual(order('reduce', hit('draft', { names: ['reduce'], confidence: 'unverified', score: 99 }), hit('checked')), ['checked', 'draft']);
});

test('a question prefers a guide, a bare name prefers a reference, history comes last', () => {
  const [guide, reference] = [hit('guide', { type: 'guide' }), hit('reference', { type: 'reference' })];
  assert.deepEqual(order('how to cache files', reference, guide), ['guide', 'reference']);
  assert.deepEqual(order('caching', guide, reference), ['reference', 'guide']);
  // Without a reference page, a lone term leads to the page that explains it, not to one that uses it more often.
  const concept = hit('concept', { score: 1 });
  assert.deepEqual(order('no-cache', hit('how-to', { type: 'guide', score: 1.1 }), concept, reference), ['reference', 'concept', 'how-to']);
  assert.deepEqual(order('caching', hit('old', { lifecycle: 'historical', score: 2 }), hit('now')), ['now', 'old']);
});

test('operators are found alone or among words, and only when they match whole', () => {
  const symbols = ['?', '??', '??=', '=>'].map((symbol) => ({ symbol, names: [symbol], scope: [] }));
  assert.deepEqual(findSymbols('js => ??', symbols).map((s) => s.symbol), ['??', '=>']);
  assert.deepEqual(findSymbols('?.', symbols), []);
});

test('the generated types match the schema', async () => {
  assert.equal(readFileSync(join(root, OUTPUT), 'utf8'), await generateTypes(root), 'run pnpm generate');
});

test('wefik new writes a page of each type that passes every rule', () => {
  const copy = mkdtempSync(join(tmpdir(), 'wefik-new-'));
  try {
    for (const dir of ['schemas', 'taxonomy', 'sources', 'templates', 'content']) cpSync(join(root, dir), join(copy, dir), { recursive: true });
    const files = PAGE_TYPES.map((type) => scaffold(copy, type, `languages/python/stdlib/itertools/new-${type}`, 'a-writer'));
    const corpus = loadCorpus(copy);
    for (const file of files) {
      const page = corpus.pages.find((p) => p.file === file)!;
      assert.deepEqual(checkPage(corpus, page).filter((f) => f.level === 'error'), [], file);
      assert.doesNotMatch(page.source, /DOMAIN|YYYY|your-handle|REQUIRED_TARGETS/, file);
    }
    const refuse = (...args: [string, string, string?]) => assert.throws(() => scaffold(copy, ...args), ConfigError);
    refuse('essay', 'languages/python/stdlib/itertools/x');
    refuse('recipe', 'languages/python/nowhere/x');
    refuse('recipe', 'languages/python/stdlib/itertools/Not Valid');
    refuse('recipe', 'languages/python/stdlib/itertools/new-recipe', 'a-writer');
    refuse('recipe', 'languages/python/stdlib/itertools/x', 'not a handle');
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});

test('grading names what a draft still needs', () => {
  const corpus = loadCorpus();
  // The first half of a real page, so that this keeps working when the page itself is finished.
  const { file, source } = corpus.pages.find((p) => p.data.type === 'tutorial')!;
  const page = parsePage(file, source.slice(0, source.indexOf('## Step 3')));
  const { level, missing, judgement } = gradePage(corpus, page);
  assert.equal(level, 'draft');
  assert.ok(missing.some((task) => /words, and a tutorial page needs at least 1000/.test(task)));
  assert.ok(missing.some((task) => /verified_by to a person/.test(task)));
  assert.ok(judgement.length > 0);
});

test('every relative link and anchor in the repository resolves', () => {
  const { checked, found } = checkMarkdownLinks(root);
  assert.ok(checked > 300, `only ${checked} links found`);
  assert.deepEqual(found, []);
});

test('header rules match like Cloudflare: a splat spans slashes and rules add up', () => {
  const rules = parseHeaders('/*\n  A: 1\n\n/x/*\n  B: 2: 3\n/y.md\n  C: 4\n');
  const names = (path: string) => rules.filter((r) => r.pattern.test(path)).flatMap((r) => r.headers.map(([k, v]) => `${k}=${v}`));
  assert.deepEqual(names('/x/a/b'), ['a=1', 'b=2: 3']);
  assert.deepEqual(names('/yXmd'), ['a=1']);
});
