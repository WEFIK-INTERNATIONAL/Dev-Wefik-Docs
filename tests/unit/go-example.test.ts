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
  // an io.Reader parameter has no safe literal sample → refuse (no fabricated example).
  assert.equal(goExample('bufio', 'NewReader', 'func NewReader(rd io.Reader) *Reader'), null);
});

test('goExample refuses a function that returns nothing to print', () => {
  assert.equal(goExample('x', 'Noop', 'func Noop(s string)'), null);
});

test('goSignatureParts keeps a parenthesized multi-return separate from the params', () => {
  assert.deepEqual(goSignatureParts('func Atoi(s string) (int, error)'), {
    name: 'Atoi',
    params: [{ name: 's', type: 'string', variadic: false }],
    returns: 'int, error',
  });
  const cut = goSignatureParts('func Cut(s, sep string) (before, after string, found bool)')!;
  assert.deepEqual(cut.params, [{ name: 's', type: 'string', variadic: false }, { name: 'sep', type: 'string', variadic: false }]);
  // a func-typed parameter keeps its spaces (split on the FIRST space, not the last)
  const cf = goSignatureParts('func ContainsFunc(s string, f func(rune) bool) bool')!;
  assert.deepEqual(cf.params, [{ name: 's', type: 'string', variadic: false }, { name: 'f', type: 'func(rune) bool', variadic: false }]);
});

test('goExample runs a multi-return function and records every returned value', () => {
  assert.equal(goExample('strconv', 'Atoi', 'func Atoi(s string) (int, error)')!.output, '42 <nil>');
  assert.equal(goExample('strings', 'Cut', 'func Cut(s, sep string) (before, after string, found bool)')!.output, 'Hell , World true');
  // the strconv "42" sample is wrong for a bool parser — a name-aware rule gives ParseBool a real bool string
  assert.equal(goExample('strconv', 'ParseBool', 'func ParseBool(str string) (bool, error)')!.output, 'true <nil>');
});

test('goExample builds a rune predicate / mapper / byte-slice and an error argument', () => {
  assert.equal(goExample('strings', 'ContainsFunc', 'func ContainsFunc(s string, f func(rune) bool) bool')!.output, 'true');
  assert.equal(goExample('strings', 'Map', 'func Map(mapping func(rune) rune, s string) string')!.output, 'Hell0, W0rld');
  assert.equal(goExample('bytes', 'Join', 'func Join(s [][]byte, sep []byte) []byte')!.output, 'aob');
  assert.equal(goExample('errors', 'Join', 'func Join(errs ...error) error')!.output, 'a\nb');
});

test('goExample renders a [][]byte return readably with %q, not raw byte numbers', () => {
  const ex = goExample('bytes', 'Fields', 'func Fields(s []byte) [][]byte')!;
  assert.match(ex.program, /fmt\.Printf\("%q/);
  assert.equal(ex.output, '["Hello," "World"]');
});

test('goExample still refuses a type it has no safe sample for (unicode.SpecialCase)', () => {
  assert.equal(goExample('strings', 'ToUpperSpecial', 'func ToUpperSpecial(c unicode.SpecialCase, s string) string'), null);
});

test('goExample renders a []rune return as characters (%c), not raw code points', () => {
  const ex = goExample('bytes', 'Runes', 'func Runes(s []byte) []rune')!;
  assert.match(ex.program, /fmt\.Printf\("%c/);
  assert.equal(ex.output, '[H e l l o ,   W o r l d]');
});

test('goExample advances the sample after a []string so a separator argument differs', () => {
  // strings.Join(elems []string, sep string): the separator must not reuse the first string sample.
  assert.equal(goExample('strings', 'Join', 'func Join(elems []string, sep string) string')!.output, 'aoboc');
});

test('goExample gives affix/equality functions a real second argument so the headline is meaningful', () => {
  // HasPrefix/HasSuffix/EqualFold/Equal/Trim*/Cut* get a true prefix/suffix/case-variant, not an unrelated "o".
  assert.equal(goExample('strings', 'HasPrefix', 'func HasPrefix(s, prefix string) bool')!.output, 'true');
  assert.equal(goExample('strings', 'HasSuffix', 'func HasSuffix(s, suffix string) bool')!.output, 'true');
  assert.equal(goExample('strings', 'EqualFold', 'func EqualFold(s, t string) bool')!.output, 'true');
  assert.equal(goExample('bytes', 'Equal', 'func Equal(a, b []byte) bool')!.output, 'true');
  assert.equal(goExample('strings', 'TrimPrefix', 'func TrimPrefix(s, prefix string) string')!.output, ', World');
});
