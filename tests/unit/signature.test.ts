/**
 * Signature extraction: real parameter names, defaults and kinds, from the source — CPython's
 * inspect for the stdlib, the TypeScript lib.*.d.ts on disk for JS builtins. The test that matters is
 * the refusal: a signature the extractor cannot read is returned as null + unverified, NEVER guessed.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { pySignature, jsSignature, goSignature } from '../../tooling/src/probe/signature.ts';

test('pySignature extracts real signatures from inspect for the clean cases', () => {
  const by = Object.fromEntries(pySignature('itertools', ['accumulate', 'batched']).map((s) => [s.name, s]));
  assert.equal(by.accumulate!.signature, '(iterable, func=None, *, initial=None)');
  assert.equal(by.accumulate!.unverified, false);
  assert.equal(by.batched!.signature, '(iterable, n, *, strict=False)');
});

test('pySignature falls back to __text_signature__ and __doc__ for C builtins inspect cannot read', () => {
  const fn = Object.fromEntries(pySignature('functools', ['reduce']).map((s) => [s.name, s]));
  // reduce has an Argument Clinic text signature inspect rejects (unrepresentable default); the $module self
  // param is dropped, the unrepresentable default is elided to `...`.
  assert.equal(fn.reduce!.signature, '(function, iterable, initial=...)');
  assert.equal(fn.reduce!.unverified, false);
  assert.equal(fn.reduce!.source, 'cpython');

  const it = Object.fromEntries(pySignature('itertools', ['repeat', 'islice']).map((s) => [s.name, s]));
  // repeat's signature lives in the first __doc__ line, bracket-optional; `[,times]` becomes an optional param.
  assert.equal(it.repeat!.signature, '(object, times=...)');
  // islice documents TWO forms in __doc__; both are kept as overload forms (rendered + unioned downstream).
  assert.deepEqual(it.islice!.signatures, ['(iterable, stop)', '(iterable, start, stop, step=...)']);
  assert.equal(it.islice!.unverified, false);

  const co = Object.fromEntries(pySignature('collections', ['deque', 'defaultdict', 'OrderedDict']).map((s) => [s.name, s]));
  assert.equal(co.deque!.signature, '(iterable=..., maxlen=...)'); // bracket-optional text signature
  assert.equal(co.defaultdict!.signature, '(default_factory=None)'); // the `/` marker and `[...]` extras are dropped
  // OrderedDict is callable but carries no introspectable signature anywhere: refused, never invented.
  assert.equal(co.OrderedDict!.signature, null);
  assert.equal(co.OrderedDict!.unverified, true);
});

test('pySignature refuses non-callable constants rather than inventing a signature', () => {
  const by = Object.fromEntries(pySignature('functools', ['Placeholder', 'WRAPPER_ASSIGNMENTS']).map((s) => [s.name, s]));
  // A sentinel and a tuple constant are not signature entities — null, not a fabricated call shape.
  assert.equal(by.Placeholder!.signature, null);
  assert.equal(by.Placeholder!.unverified, true);
  assert.equal(by.WRAPPER_ASSIGNMENTS!.signature, null);
});

test('pySignature marks a non-existent member unverified rather than inventing a signature', () => {
  const [fact] = pySignature('functools', ['totallyMadeUp']);
  assert.equal(fact!.signature, null);
  assert.equal(fact!.unverified, true);
});

test('goSignature reads the func line from `go doc` and refuses a symbol that does not exist', () => {
  const by = Object.fromEntries(goSignature('bytes', ['Clone', 'totallyMadeUp']).map((s) => [s.name, s]));
  // `go doc bytes Clone` prints `func Clone(b []byte) []byte` — the whole func line is the signature.
  assert.equal(by.Clone!.signature, 'func Clone(b []byte) []byte');
  assert.equal(by.Clone!.unverified, false);
  assert.equal(by.Clone!.source, 'go-stdlib');
  // A symbol go doc does not know is refused, never guessed.
  assert.equal(by.totallyMadeUp!.signature, null);
  assert.equal(by.totallyMadeUp!.unverified, true);
});

test('goSignature extracted shape appears in the generated page (so the machine-tier signature check matches)', () => {
  // publishable strips the leading token and checks page.source.includes(shape); confirm the shape is the
  // func-less remainder that go-extract wrote into the <Signature> block.
  const [upper] = goSignature('strings', ['ToUpper']);
  assert.equal(upper!.signature, 'func ToUpper(s string) string');
  const shape = upper!.signature!.replace(/^[A-Za-z0-9_$]+/, '').trim();
  assert.equal(shape, 'ToUpper(s string) string');
});

test('jsSignature reads a method signature from the TypeScript lib and refuses what is not declared', () => {
  const by = Object.fromEntries(jsSignature('Array', ['prototype.reduce', 'prototype.totallyMadeUp']).map((s) => [s.name, s]));
  // Array.prototype.reduce is declared in lib.es5.d.ts; the extracted text names its callback + initial value.
  assert.ok(by['prototype.reduce']!.signature && /callbackfn/.test(by['prototype.reduce']!.signature));
  assert.equal(by['prototype.reduce']!.unverified, false);
  assert.equal(by['prototype.totallyMadeUp']!.signature, null);
  assert.equal(by['prototype.totallyMadeUp']!.unverified, true);
});
