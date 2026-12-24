import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { findRoot } from '../../tooling/src/lib/root.ts';

const root = findRoot();
const file = (name: string) => join(root, 'assets/brand', name);
const svg = (name: string) => readFileSync(file(name), 'utf8');
const paths = (name: string) => [...svg(name).matchAll(/ d="([^"]+)"/g)].map((match) => match[1]!);
const SVGS = ['glyph.svg', 'favicon.svg'];

test('no SVG has a gradient, an effect, a picture or typeset text', () => {
  for (const name of SVGS) {
    assert.doesNotMatch(svg(name), /<(linearGradient|radialGradient|filter|image|text|use|script|foreignObject)\b/, name);
  }
});

test('the glyph is one ink; the favicon carries the text colours and no others', () => {
  const tokens = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
  const [, light, dark] = /--color-text:\s*light-dark\((#\w+),\s*(#\w+)\)/.exec(tokens)!;
  assert.deepEqual([...new Set(svg('glyph.svg').match(/#[0-9a-f]{6}\b/g) ?? [])], [], 'glyph.svg uses currentColor only');
  assert.deepEqual([...new Set(svg('favicon.svg').match(/#[0-9a-f]{6}\b/g) ?? [])], [light, dark], 'favicon.svg');
});

test('the favicon copies the glyph exactly, so the two never drift', () => {
  assert.deepEqual(paths('favicon.svg'), paths('glyph.svg'));
});

test('the mark shows measured coverage: four cells, exactly one still open', () => {
  assert.equal(paths('glyph.svg').length, 4, 'four cells');
  assert.equal([...svg('glyph.svg').matchAll(/fill="none"/g)].length, 1, 'one open cell');
});

test('each PNG has the size its name promises', () => {
  const sizes = { 'favicon-32.png': [32, 32], 'apple-touch-icon-180.png': [180, 180], 'maskable-512.png': [512, 512] };
  for (const [name, size] of Object.entries(sizes)) {
    const data = readFileSync(file(name)); // width and height sit at a fixed place in the first chunk
    assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], size, name);
  }
});
