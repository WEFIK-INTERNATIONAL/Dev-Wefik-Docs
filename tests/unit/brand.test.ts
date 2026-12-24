import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { findRoot } from '../../tooling/src/lib/root.ts';

const root = findRoot();
const file = (name: string) => join(root, 'assets/brand', name);
const svg = (name: string) => readFileSync(file(name), 'utf8');
const paths = (name: string) => [...svg(name).matchAll(/ d="([^"]+)"/g)].map((match) => match[1]!);
const SVGS = ['wordmark.svg', 'wordmark-lockup.svg', 'glyph.svg', 'favicon.svg'];

test('the wordmark stays under 4 KB', () => {
  assert.ok(statSync(file('wordmark.svg')).size < 4096);
});

test('no SVG has a gradient, an effect, a picture or typeset text', () => {
  for (const name of SVGS) {
    assert.doesNotMatch(svg(name), /<(linearGradient|radialGradient|filter|image|text|use|script|foreignObject)\b/, name);
  }
});

test('the marks use the text colours and no others', () => {
  const tokens = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
  const [, light, dark] = /--color-text: light-dark\((#\w+), (#\w+)\)/.exec(tokens)!;
  for (const name of SVGS) {
    const colours = new Set(svg(name).match(/#[0-9a-f]{6}\b/g) ?? []);
    const own = name === 'wordmark.svg' || name === 'glyph.svg' ? [] : [light, dark];
    assert.deepEqual([...colours], own, name);
  }
});

test('the copies of the glyph and the letters are identical', () => {
  assert.deepEqual(paths('favicon.svg'), paths('glyph.svg'));
  assert.deepEqual(paths('wordmark-lockup.svg').slice(0, 1), paths('glyph.svg'));
  assert.deepEqual(paths('wordmark-lockup.svg').slice(1, 1 + paths('wordmark.svg').length), paths('wordmark.svg'));
});

test('each PNG has the size its name promises', () => {
  const sizes = { 'favicon-32.png': [32, 32], 'apple-touch-icon-180.png': [180, 180], 'maskable-512.png': [512, 512], 'og-default.png': [1200, 630] };
  for (const [name, size] of Object.entries(sizes)) {
    const data = readFileSync(file(name)); // width and height sit at a fixed place in the first chunk
    assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], size, name);
  }
});
