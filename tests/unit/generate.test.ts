/**
 * The page generator assembles a draft reference page from facts only: the real lib/inspect signature,
 * the imported BCD compat, and honest "pending" prose. It never invents: no example is written unless one
 * was executed, and an entity with no extractable signature is skipped (signature is a hard-required block)
 * rather than given a guessed one.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseJsSignature, unionOverloads, unionPyParams, parsePyParams, assembleReference, type GenSpec } from '../../tooling/src/generate.ts';
import { loadCorpus, parsePage, type Corpus } from '../../tooling/src/lib/corpus.ts';
import { checkPage } from '../../tooling/src/validate/rules.ts';

test('parseJsSignature reads parameter names, optionality and the return type from a lib declaration', () => {
  assert.deepEqual(parseJsSignature('parseInt(string: string, radix?: number): number;'), {
    params: [{ name: 'string', type: 'string', optional: false }, { name: 'radix', type: 'number', optional: true }],
    returns: 'number',
  });
  assert.deepEqual(parseJsSignature('valueOf(): number;'), { params: [], returns: 'number' });
});

test('parseJsSignature splits a callback signature correctly (the => arrow is not a generic close)', () => {
  // Array.prototype.map: the `>` in `=> U` must not be counted as a type-argument close, or the comma
  // before thisArg is never seen and the two params collapse into one garbled entry (fabricated detail).
  const parsed = parseJsSignature('map<U>(callbackfn: (value: T, index: number, array: T[]) => U, thisArg?: any): U[];');
  assert.equal(parsed!.returns, 'U[]');
  assert.deepEqual(parsed!.params.map((p) => ({ name: p.name, optional: p.optional })), [
    { name: 'callbackfn', optional: false },
    { name: 'thisArg', optional: true },
  ]);
});

test('parsePyParams keeps *args/**kwargs, drops the / and * markers, and marks defaults and stars optional', () => {
  assert.deepEqual(parsePyParams('(func, /, *args, **keywords)').map((p) => ({ name: p.name, optional: p.optional })), [
    { name: 'func', optional: false },
    { name: '*args', optional: true },
    { name: '**keywords', optional: true },
  ]);
  assert.deepEqual(parsePyParams('(start=0, step=1)').map((p) => ({ name: p.name, optional: p.optional })), [
    { name: 'start', optional: true },
    { name: 'step', optional: true },
  ]);
  assert.deepEqual(parsePyParams('()'), []);
});

test('unionOverloads merges params across overloads: present-in-all stays required, present-in-some is optional', () => {
  const { params, returns } = unionOverloads([
    'reduce(callbackfn: (p: T, c: T, i: number, a: T[]) => T): T;',
    'reduce(callbackfn: (p: T, c: T, i: number, a: T[]) => T, initialValue: T): T;',
    'reduce<U>(callbackfn: (p: U, c: T, i: number, a: T[]) => U, initialValue: U): U;',
  ]);
  assert.deepEqual(params.map((p) => ({ name: p.name, optional: p.optional })), [
    { name: 'callbackfn', optional: false }, // in every overload, always required
    { name: 'initialValue', optional: true }, // absent from the first overload → optional
  ]);
  assert.equal(returns, 'T'); // the first overload's return
});

test('unionPyParams unions a Python builtin documented in two forms (islice), taking order from the fuller form', () => {
  // itertools.islice documents islice(iterable, stop) AND islice(iterable, start, stop[, step]).
  const params = unionPyParams([parsePyParams('(iterable, stop)'), parsePyParams('(iterable, start, stop, step=...)')]);
  assert.deepEqual(params.map((p) => ({ name: p.name, optional: p.optional })), [
    { name: 'iterable', optional: false }, // in both forms, never optional
    { name: 'start', optional: true }, // absent from the (iterable, stop) form → optional
    { name: 'stop', optional: false }, // in both forms
    { name: 'step', optional: true }, // present only in the fuller form, and optional there
  ]);
});

test('assembleReference renders every overload signature and uses pre-computed params', () => {
  const page = assembleReference(spec({
    signatures: ['reduce(callbackfn: C): T;', 'reduce(callbackfn: C, initialValue: T): T;'],
    params: [{ name: 'callbackfn', type: 'C', optional: false }, { name: 'initialValue', type: 'T', optional: true }],
    returns: 'T',
  }))!;
  assert.match(page, /Number\.isInteger\(callbackfn: C\): T/); // first overload rendered
  assert.match(page, /Number\.isInteger\(callbackfn: C, initialValue: T\): T/); // second overload rendered
  assert.match(page, /- name: initialValue\n {4}type: "T"\n {4}required: false/); // the optional param
});

const spec = (over: Partial<GenSpec> = {}): GenSpec => ({
  domain: 'languages',
  topic: 'javascript/builtins/number',
  slug: 'isinteger',
  title: 'Number.isInteger()',
  entity: 'languages/javascript/builtins/number#isInteger',
  qualified: 'Number.isInteger',
  signature: 'isInteger(number: unknown): boolean;',
  compatTargets: [{ target: 'chrome', since: '25', source: 'bcd' }],
  sources: [{ type: 'spec', id: 'ecma262', url: 'https://tc39.es/ecma262/', pinned_ref: '§21.1.2.3', accessed: '2026-12-28' }],
  handle: 'wefik-pipeline',
  date: '2026-12-28',
  ...over,
});

test('assembleReference emits the real signature and imported compat, and no example when none was executed', () => {
  const page = assembleReference(spec())!;
  assert.match(page, /status: draft/);
  assert.match(page, /confidence: unverified/);
  assert.match(page, /<Signature lang="js">/);
  assert.match(page, /isInteger\(number: unknown\): boolean/);
  assert.match(page, /## Compatibility/);
  assert.match(page, /- target: chrome\n {6}since: "25"/);
  assert.doesNotMatch(page, /<Example/); // never an invented example
  assert.doesNotMatch(page, /replace this sample/); // never the template placeholder
});

test('assembleReference quotes a non-identifier param name (Python *args) so the Params YAML stays valid', () => {
  const page = assembleReference(spec({
    signature: '(iterable, *args)', signatures: ['(iterable, *args)'], lang: 'python',
    params: [{ name: 'iterable', type: 'unverified', optional: false }, { name: '*args', type: 'unverified', optional: true }],
    returns: null,
  }))!;
  assert.match(page, /- name: iterable\n/); // a plain identifier stays unquoted
  assert.match(page, /- name: "\*args"\n/); // the star name is quoted, or YAML reads * as an alias
});

test('assembleReference returns null for an entity with no extractable signature, never guessing one', () => {
  // signature is a hard-required block; an entity the source does not declare is skipped, not faked.
  assert.equal(assembleReference(spec({ signature: null })), null);
});

test('assembleReference skips a non-method (property) declaration rather than garbling it', () => {
  // A value member like `Symbol.iterator` is a property, not a callable — skip it, do not emit a mangled page.
  assert.equal(assembleReference(spec({ signature: 'readonly description: string;' })), null);
});

test('assembleReference includes an executed example when one is supplied', () => {
  const page = assembleReference(spec({ example: { expression: 'Number.isInteger(42)', output: 'true', target: 'node@22' } }))!;
  assert.match(page, /<Example verify="run" target="node@22"/);
  assert.match(page, /Number\.isInteger\(42\)/);
});

test('an assembled page validates as a clean draft: no errors, only the deferred-example gap', () => {
  const repo = loadCorpus();
  const vocab = { ...repo.vocab, topics: new Map(repo.vocab.topics), universes: new Map(repo.vocab.universes) };
  const key = 'languages/javascript/builtins/number';
  vocab.topics.set(key, { path: key, domain: 'languages', name: 'Number', children: [], requiredTargets: [] });
  vocab.universes.set(key, { file: 'x', topic: key, source: { id: 'ecma262', pinned_ref: 'x' }, universe_size: 1, entities: [{ name: 'pipelineFixture', kind: 'method', tranche: 1 }] });
  // A fixture slug/entity that no real page uses, so this never collides with generated content.
  const page = assembleReference(spec({
    slug: 'pipeline-fixture',
    entity: 'languages/javascript/builtins/number#pipelineFixture',
    qualified: 'Number.pipelineFixture',
    title: 'Number.pipelineFixture()',
    compatTargets: [{ target: 'chrome', since: '25', source: 'bcd' }, { target: 'node', since: '0.10.0', source: 'bcd' }],
  }))!;
  const parsed = parsePage('content/reference/languages/javascript/builtins/number/pipeline-fixture.mdx', page);
  const corpus: Corpus = { root: repo.root, vocab, pages: [...repo.pages, parsed] };
  const found = checkPage(corpus, parsed);
  const errors = found.filter((f) => f.level === 'error');
  assert.deepEqual(errors, [], `generated page has errors:\n${errors.map((e) => `${e.code} ${e.message}`).join('\n')}`);
  assert.ok(found.some((f) => f.code === 'BK010'), 'the deferred example is tracked as a BK010 gap');
});
