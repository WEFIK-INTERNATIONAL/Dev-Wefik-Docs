/** Hard payload budgets from docs/01-architecture/07-performance-budget.md, measured on dist/. */
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Finding } from './validate/rules.ts';

const KB = 1024;
export const COMMON = { allJs: 35 * KB, css: 20 * KB, fonts: 60 * KB, images: 100 * KB, total: 200 * KB, requests: 12 };
/** Per page type. `js` is what runs by itself. `allJs`, above, adds what loads when the reader asks for it. */
export const BY_TYPE: Record<string, { html: number; js: number }> = {
  reference: { html: 60 * KB, js: 2 * KB },
  concept: { html: 60 * KB, js: 2 * KB },
  guide: { html: 50 * KB, js: 2 * KB },
  tutorial: { html: 70 * KB, js: 15 * KB },
  recipe: { html: 40 * KB, js: 2 * KB },
  cheatsheet: { html: 80 * KB, js: 10 * KB },
  site: { html: 60 * KB, js: 35 * KB },
};
/**
 * The playground (/play) is its own bundle with its own budget — an editor is hundreds of KB and must not be
 * held to the docs' 0 KB / 35 KB limits (ADR-0023). It still has a number: the shell's JS, gzipped. Language
 * runtimes load on demand and are not part of the shell.
 */
export const PLAY = { html: 60 * KB, js: 220 * KB, allJs: 220 * KB, total: 260 * KB };
/**
 * ADR-0012: a content page runs one inline script, which opens search and switches on offline support, and
 * tutorials run a second one for copy buttons. No script file loads until the reader opens search.
 */
const INLINE_SCRIPTS = 1;
const TUTORIAL_INLINE_SCRIPTS = 2;
const ON_REQUEST = /^_astro\/StartSearch\.astro_[^/]+\.js$/;

/** What the service worker may download on a first visit, in the background. ADR-0012 */
export const OFFLINE_LIMIT = 500 * KB;

/** Cloudflare's limit on the Free plan. Paid plans hold 100,000. docs/01-architecture/06-infrastructure.md */
export const FILES_PER_PROJECT = 20_000;

export interface PageWeight {
  page: string;
  type: string;
  html: number;
  css: number;
  js: number;
  allJs: number;
  fonts: number;
  images: number;
  total: number;
  requests: number;
  /** Scripts in the page, script files that load with it, and files its scripts import on request. */
  scripts: { inline: number; files: string[]; onRequest: string[] };
}

const gzip = (content: string | Buffer) => gzipSync(content, { level: 9 }).length;

/** The script files a piece of code names: those it needs at once, and those it imports later. */
function imports(code: string, from: string): { now: string[]; later: string[] } {
  const found = { now: [] as string[], later: [] as string[] };
  for (const [, call, path = ''] of code.matchAll(/(?:from|import)\s*(\(?)\s*["'`](\.{0,2}\/[^"'`]+\.js)["'`]/g)) {
    found[call ? 'later' : 'now'].push(path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(from), path));
  }
  return found;
}

/** Adds a file and what it imports to `now`, and what it may import later to `later`. */
function follow(dist: string, file: string, now: Set<string>, later: Set<string>): void {
  if (now.has(file) || !existsSync(join(dist, file))) return;
  now.add(file);
  const found = imports(readFileSync(join(dist, file), 'utf8'), file);
  for (const next of found.now) follow(dist, next, now, later);
  for (const next of found.later) later.add(next);
}

export function weigh(dist: string, page: string): PageWeight {
  const html = readFileSync(join(dist, page), 'utf8');
  const attr = (pattern: RegExp, text = html) => [...text.matchAll(pattern)].map((m) => m[1]!.replace(/^\//, ''));
  const type = /<body[^>]*\sdata-type="([^"]+)"/.exec(html)?.[1] ?? 'site';

  // A script in a <template> does nothing until another script copies it into the page.
  const templates = (html.match(/<template\b[\s\S]*?<\/template>/g) ?? []).join('');
  const live = html.replace(/<template\b[\s\S]*?<\/template>/g, '');
  const FILES = /\s(?:src|component-url|renderer-url|before-hydration-url)="([^"]+\.js)"/g;
  const files = new Set<string>();
  const onRequest = new Set(attr(FILES, templates));
  for (const entry of attr(FILES, live)) follow(dist, entry, files, onRequest);
  let inline = '';
  let inlineCount = 0;
  for (const [, attributes = '', code = ''] of live.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    // A data block such as JSON-LD is not executed, so it counts as HTML only.
    if (!code || /type="(?!module|text\/javascript)[^"]*"/.test(attributes)) continue;
    inline += code;
    inlineCount += 1;
    const { now, later } = imports(code, page);
    for (const file of now) follow(dist, file, files, onRequest);
    for (const file of later) onRequest.add(file);
  }
  // Everything the page can come to load. The queue grows while it is read, as files name further ones.
  const scripts = new Set(files);
  const queue = new Set(onRequest);
  for (const file of queue) follow(dist, file, scripts, queue);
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
    js: (inline ? gzip(inline) : 0) + size(files, gzip),
    allJs: (inline ? gzip(inline) : 0) + size(scripts, gzip),
    fonts: size(fonts, (b) => b.length),
    images: size(images, gzip) + (html.match(/<svg[\s\S]*?<\/svg>/g) ?? []).reduce((n, svg) => n + gzip(svg), 0),
  };
  // The search engine fetches its WebAssembly on the first query. It is compressed already.
  const engine = scripts.has('pagefind/pagefind.js') ? globSync('pagefind/wasm.*', { cwd: dist }) : [];
  // Inlined CSS, scripts and SVG are already inside the HTML's own size.
  const total =
    weight.html + size(styles, gzip) + size(scripts, gzip) + weight.fonts + size(images, gzip) + size(engine, (b) => b.length);
  return {
    page, type, ...weight, total,
    requests: 1 + styles.length + scripts.size + fonts.size + images.size + engine.length,
    scripts: { inline: inlineCount, files: [...files], onRequest: [...onRequest] },
  };
}

export function checkBudget(dist: string): { weights: PageWeight[]; found: Finding[] } {
  const weights = globSync('**/*.html', { cwd: dist })
    .filter((page) => !dirname(page).startsWith('pagefind'))
    .sort()
    .map((page) => weigh(dist, page));
  const found: Finding[] = [];
  for (const weight of weights) {
    const isPlay = weight.page === 'play/index.html' || weight.page.startsWith('play/');
    const limits = { ...COMMON, ...(isPlay ? PLAY : (BY_TYPE[weight.type] ?? BY_TYPE.site!)) };
    for (const [name, limit] of Object.entries(limits)) {
      const value = weight[name as keyof typeof limits];
      if (value <= limit) continue;
      const show = (n: number) => (name === 'requests' ? String(n) : `${(n / KB).toFixed(1)} KB`);
      found.push({ code: 'PB001', level: 'error', file: `dist/${weight.page}`, message: `${name} is ${show(value)}, over the ${show(limit)} budget for ${weight.type} pages` });
    }
    if (weight.type === 'site') continue;
    const { inline, files, onRequest } = weight.scripts;
    const extra = [...files, ...onRequest.filter((file) => !ON_REQUEST.test(file))];
    if (inline > (weight.type === 'tutorial' ? TUTORIAL_INLINE_SCRIPTS : INLINE_SCRIPTS)) extra.push(`${inline} inline scripts`);
    if (extra.length) found.push({ code: 'PB003', level: 'error', file: `dist/${weight.page}`, message: `ADR-0012 does not allow a ${weight.type} page to run ${extra.join(', ')}` });
  }
  return { weights, found };
}

/** The size of the copy the service worker saves, as sent: these file types are compressed already, or not at all. */
export function weighOffline(dist: string, limit = OFFLINE_LIMIT): { size: number; found: Finding[] } {
  const worker = readFileSync(join(dist, 'sw.js'), 'utf8');
  const urls: string[] = JSON.parse(/const PRECACHE = (\[[\s\S]*?\]);/.exec(worker)![1]!);
  const size = urls
    .map((url) => `${url.slice(1)}${url.endsWith('/') ? 'index.html' : ''}`)
    .reduce((sum, file) => {
      const content = readFileSync(join(dist, file));
      return sum + (/\.(woff2|png|pagefind|pf_\w+)$/.test(file) ? content.length : gzip(content));
    }, 0);
  const message = `the offline copy is ${Math.round(size / KB)} KB, and a first visit may download ${Math.round(limit / KB)} KB. Save search index files as they are used, not all at once`;
  return { size, found: size > limit ? [{ code: 'PB004', level: 'error', file: 'dist/sw.js', message }] : [] };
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
