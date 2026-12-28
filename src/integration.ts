/**
 * Ties the corpus to the build: stops it when a page breaks a rule, converts authored MDX, and
 * writes the files that depend on the finished output.
 */
import { createHash } from 'node:crypto';
import { globSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { close, createIndex } from 'pagefind';
import { PART_FILE } from '../tooling/src/assemble.ts';
import { weigh } from '../tooling/src/budget.ts';
import { isPublic, loadCorpus } from '../tooling/src/lib/corpus.ts';
import { toStandardMdx } from '../tooling/src/lib/mdx.ts';
import { findRoot } from '../tooling/src/lib/root.ts';
import { checkCorpus } from '../tooling/src/validate/rules.ts';
import { t } from './i18n/en.ts';
import { inBuild, PARTS, PREVIEW, SITE } from './lib/site.ts';

const root = findRoot();

/** Sent with every response. The per-page CSP with its hashes is in each page's <meta>. */
const SECURITY_HEADERS = [
  "Content-Security-Policy: frame-ancestors 'none'; object-src 'none'",
  'Permissions-Policy: camera=(), geolocation=(), microphone=()',
  'Referrer-Policy: strict-origin-when-cross-origin',
  'X-Content-Type-Options: nosniff',
];
/** Cloudflare Pages ignores header rules past this number. */
const MAX_HEADER_RULES = 100;

export function wefik(): AstroIntegration {
  return {
    name: 'wefik',
    hooks: {
      'astro:config:setup': ({ updateConfig }) => {
        const { domains } = loadCorpus(root).vocab;
        const unknown = PARTS?.filter((part) => part !== 'site' && !domains.has(part));
        if (unknown?.length) throw new Error(`WEFIK_SHARD: no domain is called ${unknown.map((part) => `"${part}"`).join(', ')}`);
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'wefik:standard-mdx',
                enforce: 'pre',
                transform(code: string, id: string) {
                  const file = id.split('?')[0]!;
                  if (!file.endsWith('.mdx') || !code.startsWith('---')) return undefined;
                  return { code: toStandardMdx(code, relative(join(root, 'content'), dirname(file))).code, map: null };
                },
              },
            ],
          },
        });
      },

      // The content layer checks each page alone. These rules need the whole corpus.
      'astro:build:start': () => {
        const errors = checkCorpus(loadCorpus(root)).filter((finding) => finding.level === 'error');
        if (!errors.length) return;
        const list = errors.map(({ code, file, line, message }) => `  ${code}  ${file}${line ? `:${line}` : ''}\n      ${message}`);
        throw new Error(`The corpus has ${errors.length} error${errors.length > 1 ? 's' : ''}:\n${list.join('\n')}`);
      },

      'astro:build:done': async ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        if (!PARTS) return logger.info(await finish(dist));
        // Astro renders the shared pages in every build. Only the part called `site` keeps them.
        for (const name of inBuild('site') ? [] : readdirSync(dist)) {
          if (name !== '_astro' && !inBuild(name)) rmSync(join(dist, name), { recursive: true });
        }
        writeFileSync(join(dist, PART_FILE), JSON.stringify({ preview: PREVIEW }));
        logger.info(`Built ${PARTS.join(', ')}. Join it with the other parts: wefik assemble`);
      },
    },
  };
}

/** Writes what depends on the whole site: the search index, response headers, redirects and service worker. */
export async function finish(dist: string): Promise<string> {
  const { pages: all, vocab } = loadCorpus(root);
  const pages = all.filter((page) => PREVIEW || isPublic(page.data.status));

  const { index } = await createIndex({ writePlayground: false });
  if (!index) throw new Error('Pagefind did not start');
  // In a fixed order, so that the same pages always give the same files. Left to list the directory itself,
  // Pagefind names its files after the order the disk returns, and readers would download them all again.
  const searchable = pages.filter((page) => page.data.status !== 'archived').map((page) => `${page.url.slice(1)}index.html`);
  for (const sourcePath of searchable.sort()) {
    const { errors } = await index.addHTMLFile({ sourcePath, content: readFileSync(join(dist, sourcePath), 'utf8') });
    if (errors.length) throw new Error(`Pagefind could not read ${sourcePath}: ${errors.join(', ')}`);
  }
  await index.writeFiles({ outputPath: join(dist, 'pagefind') });
  await close();
  const entry = JSON.parse(readFileSync(join(dist, 'pagefind/pagefind-entry.json'), 'utf8'));
  const indexed = entry.languages.en?.page_count ?? 0;
  if (indexed !== searchable.length) throw new Error(`Search indexed ${indexed} pages, not the ${searchable.length} it should`);
  // Pagefind also writes its own interfaces and a worker, which this site does not load.
  for (const file of globSync('pagefind/{pagefind-*.{js,css},wasm.unknown.*}', { cwd: dist })) {
    rmSync(join(dist, file));
  }

  writeFileSync(join(dist, '_headers'), headerRules(pages));
  writeFileSync(join(dist, '_redirects'), vocab.redirects.map(({ from, to }) => `${from} ${to} 308\n`).join(''));
  const count = writeServiceWorker(dist);
  return `${pages.length} content pages, ${indexed} searchable, ${count} files saved for offline use`;
}

// ponytail: one rule per page fits Cloudflare's 100-rule limit until about 95 published pages. Drafts are
// excluded from the production _headers, so only published pages count toward the cap (checked below).
// Past ~95 published pages, move these to a Pages Function on *.md, which reads them from the file's own
// frontmatter (RFC-0005).
export function headerRules(pages: ReturnType<typeof loadCorpus>['pages']): string {
  const rules: [string, string[]][] = [
    ['/*', [...SECURITY_HEADERS, ...(PREVIEW ? ['X-Robots-Tag: noindex'] : [])]],
    ['/_astro/*', ['Cache-Control: public, max-age=31536000, immutable']],
    ['/sw.js', ['Cache-Control: no-cache']],
    ...pages.map(({ url, data }): [string, string[]] => [
      `${url.slice(0, -1)}.md`,
      [
        'Content-Type: text/markdown; charset=utf-8',
        `Link: <${SITE}${url}>; rel="canonical"`,
        `X-Wefik-Schema-Version: ${data.schema_version}`,
        `X-Wefik-Confidence: ${data.confidence}`,
        // Absent rather than empty when nobody has verified the page.
        ...(data.last_verified ? [`X-Wefik-Last-Verified: ${data.last_verified}`] : []),
      ],
    ]),
  ];
  // Drafts never reach Cloudflare (the production build excludes them), so only the rules that deploy
  // count. The preview _headers still lists every page; it is a local artefact Cloudflare never serves.
  const deployed = rules.length - pages.filter((page) => !isPublic(page.data.status)).length;
  if (deployed > MAX_HEADER_RULES) {
    throw new Error(`_headers needs ${deployed} rules, and Cloudflare Pages applies ${MAX_HEADER_RULES}. See the note in src/integration.ts`);
  }
  return rules.map(([path, headers]) => `${path}\n${headers.map((header) => `  ${header}\n`).join('')}`).join('\n');
}

/** Saves the shell and the search runtime; the index itself is cached as it is used (RFC-0003, item 21). */
function writeServiceWorker(dist: string): number {
  const shell = ['index.html', 'search/index.html', 'offline/index.html', 'theme/index.html', 'search/symbols.json', 'manifest.webmanifest'];
  // The precache is near-constant in corpus size: the per-page index/ and fragment/ files are fetched
  // and cached on demand (sw.js), so a reader searches offline for anything they searched for online.
  const { files: searchScripts } = weigh(dist, 'search/index.html').scripts;
  // Precache the pagefind runtime (pagefind/*.*: loader, wasm, meta, entry) but NOT its index/ and
  // fragment/ subdirs, whose size grows with the corpus. Those are cached on fetch instead (sw.js), so
  // the offline payload stays near-constant and search works offline for queries already run online.
  const files = [...shell, ...searchScripts, ...globSync(['_astro/*.woff2', '_astro/favicon*', 'pagefind/*.*'], { cwd: dist })].sort();
  const hash = createHash('sha256');
  for (const file of files) hash.update(file).update(readFileSync(join(dist, file)));
  const urls = files.map((file) => `/${file.replace(/(^|\/)index\.html$/, '$1')}`);
  const source = readFileSync(join(root, 'src/pwa/sw.js'), 'utf8')
    .replace('__VERSION__', hash.digest('hex').slice(0, 12))
    .replace('__PRECACHE__', JSON.stringify(urls))
    .replace('__NOTICE__', JSON.stringify(t.offlineNotice));
  writeFileSync(join(dist, 'sw.js'), source);
  return urls.length;
}
