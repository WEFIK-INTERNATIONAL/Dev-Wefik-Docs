/**
 * Open Graph cards, generated per page at build time. Every shared link renders a card that states
 * the page title, its place in the taxonomy, when it was last verified, its confidence state and the
 * targets it covers — a small proof of rigour, not a blank logo.
 *
 * Drawn as SVG and rasterised with resvg (no browser, so it runs in the plain build), using the one
 * Inter file the site already ships. The colours are read from the design tokens, not hard-coded.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg, type ResvgRenderOptions } from '@resvg/resvg-js';
import { findRoot } from './lib/root.ts';

export type Confidence = 'verified' | 'inferred' | 'unverified';

export interface CardOptions {
  kind: 'site' | 'page';
  title: string;
  /** The taxonomy trail, e.g. "Languages › JavaScript". */
  eyebrow?: string;
  /** Hue angle for the domain accent, derived from the taxonomy. */
  hue?: number;
  confidence?: Confidence;
  /** last_verified, an ISO date. */
  checked?: string;
  /** verified_against, already joined, e.g. "node 24, 22". */
  against?: string;
  /** Compat target names the page covers. */
  targets?: string[];
  /** For the site card: the domains and whether each has a published page. */
  domains?: { name: string; covered: boolean }[];
}

const root = findRoot();

/** The design tokens are the single source of colour. Read the light value of each pair. */
function tokens(): Record<string, string> {
  const css = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
  const out: Record<string, string> = {};
  for (const [, name, light] of css.matchAll(/--(color-[\w-]+):\s*light-dark\((#[0-9a-f]+),\s*(#[0-9a-f]+)\)/g)) {
    if (name && light) out[name] = light;
  }
  return out;
}

/** The glyph's own paths, so the card's mark never drifts from assets/brand/glyph.svg. */
function glyphInner(): string {
  return readFileSync(join(root, 'assets/brand/glyph.svg'), 'utf8').replace(/[\s\S]*?<svg[^>]*>/, '').replace('</svg>', '').trim();
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Greedy wrap by estimated advance width. Inter's average advance is about 0.53 em. */
function wrap(text: string, fontSize: number, maxWidth: number, maxLines: number): string[] {
  const per = fontSize * 0.53;
  const max = Math.max(1, Math.floor(maxWidth / per));
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const line = lines[lines.length - 1];
    if (line && (line + ' ' + word).length <= max) lines[lines.length - 1] = `${line} ${word}`;
    else lines.push(word);
  }
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1]!.slice(0, max - 1)}…`;
  }
  return lines;
}

/** A confidence cell: full (verified), half (inferred) or outline (unverified). Reads without colour. */
function cell(x: number, y: number, s: number, state: Confidence, colour: string): string {
  const r = s * 0.22;
  const box = `x="${x}" y="${y}" width="${s}" height="${s}" rx="${r}"`;
  if (state === 'verified') return `<rect ${box} fill="${colour}"/>`;
  if (state === 'unverified') return `<rect ${box} fill="none" stroke="${colour}" stroke-width="${s * 0.13}"/>`;
  return `<clipPath id="hc"><rect ${box}/></clipPath><rect x="${x}" y="${y + s / 2}" width="${s}" height="${s / 2}" fill="${colour}" clip-path="url(#hc)"/><rect ${box} fill="none" stroke="${colour}" stroke-width="${s * 0.13}"/>`;
}

const SYMBOL: Record<Confidence, string> = { verified: '✓', inferred: '~', unverified: '!' };
const LABEL: Record<Confidence, string> = { verified: 'Verified', inferred: 'Inferred', unverified: 'Unverified' };

export function cardSvg(o: CardOptions): string {
  const c = tokens();
  const W = 1200, H = 630, P = 72;
  const ink = c['color-text']!, mut = c['color-text-muted']!, border = c['color-border']!, brand = c['color-brand']!;
  const conf = o.confidence && c[`color-${o.confidence}`] ? c[`color-${o.confidence}`]! : ink;
  const accent = o.hue !== undefined ? `hsl(${o.hue} 55% 42%)` : brand;
  const T = (x: number, y: number, size: number, weight: number, fill: string, text: string, anchor = 'start') =>
    `<text x="${x}" y="${y}" font-family="Inter var" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${size > 40 ? -0.5 : 0}">${esc(text)}</text>`;

  const parts: string[] = [
    `<rect width="${W}" height="${H}" fill="${c['color-bg']}"/>`,
    `<rect width="${W}" height="10" fill="${accent}"/>`,
    // Header: mark + wordmark, with the domain trail on the right.
    `<g transform="translate(${P} ${P - 6}) scale(1.4)" color="${ink}">${glyphInner()}</g>`,
    T(P + 62, P + 22, 26, 700, ink, 'WEFIK'),
    T(P + 62 + 92, P + 22, 26, 500, mut, 'Dev Docs'),
  ];
  if (o.eyebrow) parts.push(T(W - P, P + 22, 22, 600, accent, o.eyebrow, 'end'));

  if (o.kind === 'page') {
    const lines = wrap(o.title, 62, W - 2 * P, 3);
    lines.forEach((line, i) => parts.push(T(P, 250 + i * 76, 62, 700, ink, line)));
    const cy = 250 + lines.length * 76 + 50;
    if (o.confidence) {
      parts.push(cell(P, cy - 26, 30, o.confidence, conf));
      const note = o.confidence === 'verified'
        ? `${LABEL[o.confidence]}${o.checked ? ` · checked ${o.checked}` : ''}${o.against ? ` · ${o.against}` : ''}`
        : `${LABEL[o.confidence]}${o.checked ? ` · ${o.checked}` : ''}`;
      parts.push(T(P + 46, cy, 26, 700, conf, SYMBOL[o.confidence]));
      parts.push(T(P + 72, cy, 26, 500, mut, note));
    }
    if (o.targets?.length) {
      let x = P;
      const ty = cy + 56;
      for (const name of o.targets.slice(0, 6)) {
        const w = name.length * 12 + 28;
        parts.push(`<rect x="${x}" y="${ty - 24}" width="${w}" height="36" rx="18" fill="none" stroke="${border}" stroke-width="1.5"/>`);
        parts.push(T(x + 14, ty, 19, 500, mut, name));
        x += w + 12;
      }
    }
  } else {
    wrap(o.title, 58, W - 2 * P, 2).forEach((line, i) => parts.push(T(P, 240 + i * 70, 58, 700, ink, line)));
    if (o.domains?.length) {
      let x = P;
      const dy = 440;
      for (const d of o.domains) {
        const w = d.name.length * 11.5 + 30;
        if (x + w > W - P) break;
        parts.push(`<rect x="${x}" y="${dy - 26}" width="${w}" height="38" rx="8" fill="${d.covered ? ink : 'none'}" stroke="${d.covered ? 'none' : border}" stroke-width="1.5"/>`);
        parts.push(T(x + 15, dy, 18, 500, d.covered ? c['color-bg']! : mut, d.name));
        x += w + 10;
      }
    }
  }

  parts.push(`<line x1="${P}" y1="${H - 86}" x2="${W - P}" y2="${H - 86}" stroke="${border}" stroke-width="1.5"/>`);
  parts.push(T(P, H - 44, 26, 600, brand, 'dev.wefik.in'));
  parts.push(T(W - P, H - 44, 20, 500, mut, 'The knowledge layer for software', 'end'));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`;
}

let fontCache: Buffer | undefined;
const font = () => (fontCache ??= readFileSync(join(root, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')));

export function renderCard(o: CardOptions): Buffer {
  // fontBuffers is supported at runtime but missing from resvg's 2.6.2 types; loading by file path does not read woff2.
  const options = { font: { fontBuffers: [font()], defaultFontFamily: 'Inter var', loadSystemFonts: false } } as unknown as ResvgRenderOptions;
  return Buffer.from(new Resvg(cardSvg(o), options).render().asPng());
}
