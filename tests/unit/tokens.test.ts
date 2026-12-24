/** Keeps tokens.css equal to its specification, and every pairing the site uses readable. */
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { findRoot } from '../../tooling/src/lib/root.ts';

const root = findRoot();
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const declarations = (css: string) =>
  new Map([...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.replace(/\s+/g, ' ').trim()]));

const css = declarations(read('src/styles/tokens.css').split('@media')[0]!);
const doc = read('docs/04-design/01-design-tokens.md');
const blocks = (selector: string) =>
  declarations([...doc.matchAll(new RegExp(`^${selector} \\{\\n([\\s\\S]*?)\\n\\}`, 'gm'))].map((m) => m[1]).join('\n'));
const light = blocks(':root');
const dark = blocks('\\[data-theme="dark"\\]');

const resolve = (name: string, theme: 'light' | 'dark'): string => {
  const value = css.get(name) ?? assert.fail(`${name} is not defined`);
  const alias = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
  if (alias) return resolve(alias, theme);
  const pair = /^light-dark\((#\w+), (#\w+)\)$/.exec(value);
  return pair ? pair[theme === 'light' ? 1 : 2]! : value;
};

test('tokens.css has every token in the spec, with the same values in both themes', () => {
  assert.ok(light.size > 80, `only ${light.size} tokens found in the spec`);
  assert.deepEqual([...css.keys()].sort(), [...light.keys()].sort());
  for (const name of light.keys()) {
    const expected = light.get(name)!;
    if (dark.has(name)) assert.equal(css.get(name), `light-dark(${expected}, ${dark.get(name)})`);
    else assert.equal(css.get(name), expected);
  }
});

test('every colour has a value for both themes', () => {
  for (const [name, value] of css) {
    if (name.startsWith('--color-')) assert.match(value, /^(light-dark\(|var\()/, name);
  }
});

function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, blue] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * blue!;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** [text or mark, surfaces it appears on, minimum ratio] */
const SURFACES = ['--color-bg', '--color-bg-subtle', '--color-bg-raised'];
const PAIRS: [string, string[], number][] = [
  ['--color-text', [...SURFACES, '--color-bg-code'], 7],
  ...['--color-text-muted', '--color-text-subtle', '--color-link', '--color-link-visited', '--color-brand-hover', '--color-success', '--color-warning', '--color-danger', '--color-info', '--color-compat-yes', '--color-compat-no', '--color-compat-partial', '--color-compat-unknown', '--color-verified', '--color-inferred', '--color-unverified'].map(
    (name): [string, string[], number] => [name, SURFACES, 4.5],
  ),
  // Syntax colours, on code.
  ...['--color-brand', '--color-success', '--color-link-visited', '--color-text-muted'].map((name): [string, string[], number] => [name, ['--color-bg-code'], 4.5]),
  ['--color-text-inverse', ['--color-compat-yes', '--color-brand'], 4.5],
  ['--color-focus', [...SURFACES, '--color-bg-code'], 3],
];
for (const theme of ['light', 'dark'] as const) {
  test(`contrast in the ${theme} theme`, () => {
    for (const [name, surfaces, minimum] of PAIRS) {
      for (const surface of surfaces) {
        const ratio = contrast(resolve(name, theme), resolve(surface, theme));
        assert.ok(ratio >= minimum, `${name} on ${surface} is ${ratio.toFixed(2)}, below ${minimum}`);
      }
    }
  });
}

test('every token a stylesheet or component uses exists', () => {
  for (const file of globSync('src/**/*.{css,astro,tsx}', { cwd: root })) {
    const text = read(file);
    const own = new Set([...text.matchAll(/(--[\w-]+):/g)].map((m) => m[1]!));
    for (const [, name = ''] of text.matchAll(/var\((--[\w-]+)/g)) assert.ok(css.has(name) || own.has(name), `${file} uses ${name}`);
  }
});

// The content-security policy (astro.config.ts) forbids inline style attributes — only hashed <style>
// elements pass. A per-instance value belongs on a class or a data-* attribute, read by a hashed rule
// (e.g. domainAccentCss) or expressed as an SVG geometry attribute, never as style="--x:…".
test('no component sets an inline style attribute (the CSP forbids it)', () => {
  const offenders = globSync('src/**/*.{astro,tsx}', { cwd: root }).filter((file) => /\sstyle\s*=\s*["'{]/.test(read(file)));
  assert.deepEqual(offenders, [], 'inline style attributes break the CSP; use a class, a data-* attribute with a hashed <style>, or an SVG geometry attribute');
});
