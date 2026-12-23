/** Hard payload budgets from docs/01-architecture/07-performance-budget.md, measured on dist/. */
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Finding } from './validate/rules.ts';

const KB = 1024;
export const COMMON = { css: 20 * KB, fonts: 60 * KB, images: 100 * KB, total: 200 * KB, requests: 12 };
/** Per page type. Pages that are not content may carry the search island. */
export const BY_TYPE: Record<string, { html: number; js: number }> = {
  reference: { html: 60 * KB, js: 0 },
  concept: { html: 60 * KB, js: 0 },
  guide: { html: 50 * KB, js: 0 },
  tutorial: { html: 70 * KB, js: 15 * KB },
  recipe: { html: 40 * KB, js: 0 },
  cheatsheet: { html: 80 * KB, js: 10 * KB },
  site: { html: 60 * KB, js: 35 * KB },
};

/** Cloudflare's limit on the Free plan. Paid plans hold 100,000. docs/01-architecture/06-infrastructure.md */
export const FILES_PER_PROJECT = 20_000;

export interface PageWeight {
  page: string;
  type: string;
  html: number;
  css: number;
  js: number;
  fonts: number;
  images: number;
  total: number;
  requests: number;
}

const gzip = (content: string | Buffer) => gzipSync(content, { level: 9 }).length;

/** Follows static and dynamic imports, so a chunk pulled in by an island is counted too. */
function scriptGraph(dist: string, entry: string, seen = new Set<string>()): Set<string> {
  if (seen.has(entry) || !existsSync(join(dist, entry))) return seen;
  seen.add(entry);
  const source = readFileSync(join(dist, entry), 'utf8');
  for (const [, path = ''] of source.matchAll(/(?:from|import)\s*\(?\s*["'`](\.{0,2}\/[^"'`]+\.js)["'`]/g)) {
    scriptGraph(dist, path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(entry), path), seen);
  }
  return seen;
}

export function weigh(dist: string, page: string): PageWeight {
  const html = readFileSync(join(dist, page), 'utf8');
  const attr = (pattern: RegExp) => [...html.matchAll(pattern)].map((m) => m[1]!.replace(/^\//, ''));
  const type = /<body[^>]*\sdata-type="([^"]+)"/.exec(html)?.[1] ?? 'site';

  const scripts = new Set<string>();
  for (const entry of attr(/\s(?:src|component-url|renderer-url|before-hydration-url)="([^"]+\.js)"/g)) {
    for (const file of scriptGraph(dist, entry)) scripts.add(file);
  }
  let inline = '';
  for (const [, attributes = '', code = ''] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    // A data block such as JSON-LD is not executed, so it counts as HTML only.
    if (/type="(?!module|text\/javascript)[^"]*"/.test(attributes)) continue;
    inline += code;
    for (const [, path = ''] of code.matchAll(/import\(?\s*["'](\/[^"']+\.js)["']/g)) {
      for (const file of scriptGraph(dist, path.slice(1))) scripts.add(file);
    }
  }
  const styles = attr(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g);
  const inlineStyles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('');
  const css = inlineStyles + styles.map((file) => readFileSync(join(dist, file), 'utf8')).join('');
  const fonts = new Set(
    [...css.matchAll(/url\(["']?(\/[^"')]+\.woff2)["']?\)/g)].map((m) => m[1]!.slice(1)),
  );
  const images = new Set(attr(/<img[^>]*\ssrc="([^"]+)"/g).filter((file) => existsSync(join(dist, file))));

  const size = (files: Iterable<string>, measure: (b: Buffer) => number) =>
    [...files].reduce((sum, file) => sum + measure(readFileSync(join(dist, file))), 0);
  const weight = {
    html: gzip(html),
    css: css ? gzip(css) : 0,
    js: (inline ? gzip(inline) : 0) + size(scripts, gzip),
    fonts: size(fonts, (b) => b.length),
    images: size(images, gzip) + (html.match(/<svg[\s\S]*?<\/svg>/g) ?? []).reduce((n, svg) => n + gzip(svg), 0),
  };
  // The search engine fetches its WebAssembly on the first query. It is compressed already.
  const engine = scripts.has('pagefind/pagefind.js') ? globSync('pagefind/wasm.*', { cwd: dist }) : [];
  // Inlined CSS, scripts and SVG are already inside the HTML's own size.
  const total =
    weight.html + size(styles, gzip) + size(scripts, gzip) + weight.fonts + size(images, gzip) + size(engine, (b) => b.length);
  return { page, type, ...weight, total, requests: 1 + styles.length + scripts.size + fonts.size + images.size + engine.length };
}

export function checkBudget(dist: string): { weights: PageWeight[]; found: Finding[] } {
  const weights = globSync('**/*.html', { cwd: dist })
    .filter((page) => !dirname(page).startsWith('pagefind'))
    .sort()
    .map((page) => weigh(dist, page));
  const found: Finding[] = [];
  for (const weight of weights) {
    const limits = { ...COMMON, ...(BY_TYPE[weight.type] ?? BY_TYPE.site!) };
    for (const [name, limit] of Object.entries(limits)) {
      const value = weight[name as keyof typeof limits];
      if (value <= limit) continue;
      const show = (n: number) => (name === 'requests' ? String(n) : `${(n / KB).toFixed(1)} KB`);
      found.push({ code: 'PB001', level: 'error', file: `dist/${weight.page}`, message: `${name} is ${show(value)}, over the ${show(limit)} budget for ${weight.type} pages` });
    }
  }
  return { weights, found };
}

/**
 * Files in dist/, by the part of the site they belong to. The site deploys as one project for now, so the
 * sum has to fit. Once each domain has a project of its own, check every part against the limit instead.
 */
export function countFiles(dist: string, domains: string[], limit = FILES_PER_PROJECT): { total: number; parts: [string, number][]; found: Finding[] } {
  const files = globSync('**/*', { cwd: dist }).filter((file) => statSync(join(dist, file)).isFile());
  const byPart = Map.groupBy(files, (file) => domains.find((domain) => file.startsWith(`${domain}/`)) ?? 'site');
  const found: Finding[] = [];
  if (files.length > limit) {
    const message = `${files.length} files, and one Cloudflare project holds ${limit} on the Free plan. Give each domain its own project`;
    found.push({ code: 'PB002', level: 'error', file: 'dist', message });
  }
  return { total: files.length, parts: [...byPart].map(([part, list]): [string, number] => [part, list.length]).sort((a, b) => b[1] - a[1]), found };
}
