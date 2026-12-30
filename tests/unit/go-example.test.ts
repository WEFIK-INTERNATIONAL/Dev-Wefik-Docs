/**
 * The Go example executor builds a candidate call from a `go doc` signature, compiles+runs it with
 * `go run`, and records the REAL output. Like pyExample/jsExample it REFUSES what it cannot build
 * (a func/interface/pointer param, a function that returns nothing) rather than guessing — no fabrication.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { goSignatureParts, goExample } from '../../tooling/src/probe/go-example.ts';

test('goSignatureParts parses names, a Go grouped shared type, and the return', () => {
  assert.deepEqual(goSignatureParts('func Contains(s, substr string) bool'), {
    name: 'Contains',
    params: [
      { name: 's', type: 'string', variadic: false },
      { name: 'substr', type: 'string', variadic: false },
    ],
    returns: 'bool',
  });
  assert.deepEqual(goSignatureParts('func Clone(b []byte) []byte')!.params, [{ name: 'b', type: '[]byte', variadic: false }]);
});

test('goExample builds, runs, and records the real output for a simple string function', () => {
  const ex = goExample('strings', 'ToUpper', 'func ToUpper(s string) string');
  assert.ok(ex, 'ToUpper should be buildable');
  assert.match(ex!.program, /package main/);
  assert.match(ex!.program, /strings\.ToUpper\("Hello, World"\)/);
  assert.equal(ex!.output, 'HELLO, WORLD');
  assert.equal(ex!.target, 'go@1.26');
});

test('goExample records a real integer/string result', () => {
  assert.equal(goExample('strconv', 'Itoa', 'func Itoa(i int) string')!.output, '3');
  // errors.New printed via Println shows the message text.
  assert.equal(goExample('errors', 'New', 'func New(text string) error')!.output, 'Hello, World');
});

test('goExample refuses a function whose parameter type it cannot safely build', () => {
  // Map takes a `func(rune) rune` — no safe sample value exists, so refuse (no fabricated example).
  assert.equal(goExample('strings', 'Map', 'func Map(mapping func(rune) rune, s string) string'), null);
});

test('goExample refuses a function that returns nothing to print', () => {
  assert.equal(goExample('x', 'Noop', 'func Noop(s string)'), null);
});
