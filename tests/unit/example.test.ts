/**
 * Example generation: build a candidate call from the extracted signature, EXECUTE it in the real
 * runtime, and record the actual returned value. An example is kept only if it ran and produced a clean,
 * deterministic output; a candidate that errors, that cannot be built from known samples, or that prints a
 * memory address is discarded. No output is ever written that was not observed.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseParams, pyCandidate, pyExample, jsCandidate, jsExample } from '../../tooling/src/probe/example.ts';

test('parseParams reads required positionals and skips markers and defaulted params', () => {
  assert.deepEqual(parseParams('(iterable, n, *, strict=False)'), [
    { name: 'iterable', required: true },
    { name: 'n', required: true },
    { name: 'strict', required: false },
  ]);
  assert.deepEqual(parseParams('(func, /, *args, **keywords)').filter((p) => p.required).map((p) => p.name), ['func']);
});

test('pyCandidate fills required params from the sample table and omits defaulted ones', () => {
  assert.equal(pyCandidate('itertools', 'batched', '(iterable, n, *, strict=False)'), "itertools.batched('ABCDEFG', 3)");
});

test('pyCandidate refuses when a required parameter has no known sample', () => {
  assert.equal(pyCandidate('x', 'y', '(frobnicator, widget)'), null);
});

test('pyExample executes the candidate and records the real, deterministic output', () => {
  const example = pyExample('itertools', 'batched');
  assert.ok(example, 'expected an example for itertools.batched');
  assert.equal(example!.expression, "list(itertools.batched('ABCDEFG', 3))");
  assert.equal(example!.output, "[('A', 'B', 'C'), ('D', 'E', 'F'), ('G',)]");
});

test('pyExample yields nothing for a C builtin whose signature cannot be read', () => {
  // functools.reduce has no inspect signature, so no candidate can be built — and that is fine.
  assert.equal(pyExample('functools', 'reduce'), null);
});

// JS example generation -------------------------------------------------------

test('jsCandidate builds a static call for a known required param type', () => {
  // Number.isNaN(number: unknown): boolean — unknown maps to sample 1
  assert.equal(jsCandidate('Number', 'isNaN', 'isNaN(number: unknown): boolean'), 'Number.isNaN(1)');
});

test('jsCandidate builds a prototype call using the class instance and required param', () => {
  // String.prototype.includes(searchString: string, position?: number): boolean
  // string maps to 'x'; position is optional — omitted
  assert.equal(jsCandidate('String', 'prototype.includes', 'includes(searchString: string, position?: number): boolean'), "'hello'.includes('x')");
});

test('jsCandidate uses the name-based override for maxLength over the type-based sample', () => {
  // String.prototype.padStart(maxLength: number, fillString?: string): string
  // name "maxLength" → 10, not the generic number sample 1
  assert.equal(jsCandidate('String', 'prototype.padStart', 'padStart(maxLength: number, fillString?: string): string'), "'hello'.padStart(10)");
});

test('jsCandidate refuses when a required param has a function type', () => {
  // Array.prototype.forEach has a required callbackfn with an arrow type
  assert.equal(jsCandidate('Array', 'prototype.forEach', 'forEach(callbackfn: (value: T, index: number, array: T[]) => void, thisArg?: any): void'), null);
});

test('jsCandidate refuses for a non-callable property declaration', () => {
  // length: number — no parentheses means parseJsSignature returns null
  assert.equal(jsCandidate('Array', 'prototype.length', 'length: number'), null);
});

test('jsCandidate refuses when no instance is registered for the class', () => {
  assert.equal(jsCandidate('UnknownClass', 'prototype.foo', 'foo(x: number): number'), null);
});

test('jsExample executes a Number static method and records the real output', () => {
  const example = jsExample('Number', 'isNaN');
  assert.ok(example, 'expected an example for Number.isNaN');
  assert.equal(example!.expression, 'Number.isNaN(1)');
  assert.equal(example!.output, 'false');
  assert.equal(example!.source, 'runtime');
});

test('jsExample executes a String prototype method and records the real output', () => {
  const example = jsExample('String', 'prototype.includes');
  assert.ok(example, 'expected an example for String.prototype.includes');
  assert.equal(example!.expression, "'hello'.includes('x')");
  assert.equal(example!.output, 'false');
});

test('jsExample resolves a Promise prototype method via async fallback', () => {
  // Promise.prototype.then returns a pending Promise synchronously (cleanJs rejects it),
  // but the async fallback awaits the result and records the resolved value.
  const example = jsExample('Promise', 'prototype.then');
  assert.ok(example, 'expected an example for Promise.prototype.then');
  assert.equal(example!.expression, 'await (Promise.resolve(42).then())');
  assert.equal(example!.output, '42');
});

test('jsExample rejects a callback-requiring method (no candidate can be built)', () => {
  // Array.prototype.forEach requires a callback — jsCandidate returns null
  const example = jsExample('Array', 'prototype.forEach');
  assert.equal(example, null);
});
