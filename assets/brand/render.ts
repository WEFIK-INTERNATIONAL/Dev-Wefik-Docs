/** Renders the PNG files from the SVG ones. After changing an SVG, run: node assets/brand/render.ts */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

/** An SVG file, cropped or padded to `viewBox` when one is given. */
function svg(name: string, viewBox?: string): string {
  const source = readFileSync(join(import.meta.dirname, name), 'utf8');
  return viewBox ? source.replace(/viewBox="[^"]*"/, `viewBox="${viewBox}"`) : source;
}

/** The glyph in the middle of a solid tile, taking up `share` of its width. */
function tile(share: number, radius = '0'): string {
  const side = 31 / share;
  const start = 16 - side / 2;
  return `<style>svg{width:100vw;background:#0f1115;color:#e6e9ee;border-radius:${radius}}</style>
    ${svg('glyph.svg', `${start} ${start} ${side} ${side}`)}`;
}

/** The lockup, and the letters WEFIK cut from the wordmark as the credit. */
const card = `<style>
    body{display:flex;flex-direction:column;justify-content:space-between;height:630px;box-sizing:border-box;padding:200px 100px 72px;background:#fff}
    footer{border-top:2px solid #e2e5e9;padding-top:36px}footer svg{height:26px;color:#5a6472}
  </style>
  <main>${svg('wordmark-lockup.svg')}</main>
  <footer>${svg('wordmark.svg', '0 0 388 102')}</footer>`;

const files: [name: string, width: number, height: number, html: string][] = [
  ['favicon-32.png', 32, 32, tile(0.82, '6px')],
  ['apple-touch-icon-180.png', 180, 180, tile(0.6)],
  // Launchers may crop to a circle four fifths as wide as the icon. At 56% the whole W stays inside it.
  ['maskable-512.png', 512, 512, tile(0.56)],
  ['og-default.png', 1200, 630, card],
];

const browser = await chromium.launch({ channel: 'chrome' });
for (const [name, width, height, html] of files) {
  const page = await browser.newPage({ viewport: { width, height }, colorScheme: 'light' });
  await page.setContent(`<style>*{margin:0}svg{display:block}</style>${html}`);
  await page.screenshot({ path: join(import.meta.dirname, name), omitBackground: true });
}
await browser.close();
