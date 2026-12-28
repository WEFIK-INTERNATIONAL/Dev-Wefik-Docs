/**
 * Signature extraction: real parameter names, defaults and kinds, from the source — CPython's
 * inspect for the stdlib, the TypeScript lib.*.d.ts on disk for JS builtins. The test that matters is
 * the refusal: a signature the extractor cannot read is returned as null + unverified, NEVER guessed.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { pySignature, jsSignature } from '../../tooling/src/probe/signature.ts';

test('pySignature extracts real signatures and refuses C builtins instead of guessing', () => {
  const by = Object.fromEntries(pySignature('itertools', ['accumulate', 'batched', 'islice']).map((s) => [s.name, s]));
  assert.equal(by.accumulate!.signature, '(iterable, func=None, *, initial=None)');
  assert.equal(by.accumulate!.unverified, false);
  assert.equal(by.batched!.signature, '(iterable, n, *, strict=False)');
  // islice is a C builtin with no inspect metadata: refused, not invented.
  assert.equal(by.islice!.signature, null);
  assert.equal(by.islice!.unverified, true);
});

test('pySignature marks a non-existent member unverified rather than inventing a signature', () => {
  const [fact] = pySignature('functools', ['totallyMadeUp']);
  assert.equal(fact!.signature, null);
  assert.equal(fact!.unverified, true);
});

test('jsSignature reads a method signature from the TypeScript lib and refuses what is not declared', () => {
  const by = Object.fromEntries(jsSignature('Array', ['prototype.reduce', 'prototype.totallyMadeUp']).map((s) => [s.name, s]));
  // Array.prototype.reduce is declared in lib.es5.d.ts; the extracted text names its callback + initial value.
  assert.ok(by['prototype.reduce']!.signature && /callbackfn/.test(by['prototype.reduce']!.signature));
  assert.equal(by['prototype.reduce']!.unverified, false);
  assert.equal(by['prototype.totallyMadeUp']!.signature, null);
  assert.equal(by['prototype.totallyMadeUp']!.unverified, true);
});
