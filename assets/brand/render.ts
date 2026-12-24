/**
 * Renders the icon PNGs from glyph.svg. After changing the glyph, run:
 *   node --import tsx assets/brand/render.ts
 * resvg rasterises the SVG with no browser, so this needs only Node. The social card is no longer a
 * static file: it is generated per page at build time — see tooling/src/og.ts and src/pages/og/.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const dir = import.meta.dirname;
const glyph = readFileSync(join(dir, 'glyph.svg'), 'utf8').replace(/[\s\S]*?<svg[^>]*>/, '').replace('</svg>', '').trim();

const INK = '#16191d';
const TILE = '#0f1115';
const ON_DARK = '#e6e9ee';

/** The glyph on a tile, taking up `share` of the width, in `colour`. A transparent tile omits the rect. */
function icon(px: number, share: number, colour: string, tile?: string, radius = 0): Buffer {
  const span = 32 / share;
  const offset = (span - 32) / 2;
  const bg = tile ? `<rect x="${-offset}" y="${-offset}" width="${span}" height="${span}" rx="${radius}" fill="${tile}"/>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-offset} ${-offset} ${span} ${span}" color="${colour}">${bg}${glyph}</svg>`;
  return new Resvg(svg, { fitTo: { mode: 'width', value: px }, background: 'rgba(0,0,0,0)' }).render().asPng();
}

const files: [name: string, png: Buffer][] = [
  ['favicon-32.png', icon(32, 0.82, INK)],
  // iOS and Android mask these to their own shapes, so the tile is full-bleed.
  ['apple-touch-icon-180.png', icon(180, 0.56, ON_DARK, TILE)],
  // Launchers may crop to a circle four fifths as wide as the icon. At 52% the whole mark stays inside it.
  ['maskable-512.png', icon(512, 0.52, ON_DARK, TILE)],
];
for (const [name, png] of files) writeFileSync(join(dir, name), png);
console.log(`rendered ${files.map(([name]) => name).join(', ')}`);
