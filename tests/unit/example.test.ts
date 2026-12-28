/**
 * Example generation: build a candidate call from the extracted signature, EXECUTE it in the real
 * runtime, and record the actual returned value. An example is kept only if it ran and produced a clean,
 * deterministic output; a candidate that errors, that cannot be built from known samples, or that prints a
 * memory address is discarded. No output is ever written that was not observed.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseParams, pyCandidate, pyExample } from '../../tooling/src/probe/example.ts';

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
