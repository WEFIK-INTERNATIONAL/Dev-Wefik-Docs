/** Internal link integrity over the repository's Markdown and the built site, and external liveness. */
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import type { Corpus } from './lib/corpus.ts';
import type { Finding } from './validate/rules.ts';

const SITE = 'https://dev.wefik.in';
const stripCode = (text: string) =>
  text.replace(/^\s*(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\s*\1`*\s*$/gm, (m) => m.replace(/[^\n]/g, '')).replace(/`[^`\n]*`/g, '');

/** GitHub's heading anchor rule. */
const slug = (heading: string) =>
  heading.trim().toLowerCase().replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

function markdownAnchors(file: string): Set<string> {
  const seen = new Map<string, number>();
  const anchors = new Set<string>();
  const text = readFileSync(file, 'utf8').replace(/^\s*(`{3,}|~{3,})[\s\S]*?\n\s*\1/gm, '');
  for (const [, heading = ''] of text.matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)) {
    const base = slug(heading.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'));
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    anchors.add(n ? `${base}-${n}` : base);
  }
  return anchors;
}

export function checkMarkdownLinks(root: string): { checked: number; found: Finding[] } {
  const files = globSync('**/*.{md,mdx}', {
    cwd: root,
    exclude: (name) => ['node_modules', 'dist', '.git', '.astro'].includes(String(name).split('/').at(-1)!),
  }).sort();
  const found: Finding[] = [];
  let checked = 0;
  for (const file of files) {
    stripCode(readFileSync(join(root, file), 'utf8')).split('\n').forEach((text, i) => {
      for (const [, raw = ''] of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
        const target = raw.trim().split(/\s/)[0]!;
        if (/^([a-z][a-z\d+.-]*:|\/)/i.test(target)) continue;
        checked++;
        const [path = '', anchor] = target.split('#');
        const resolved = path ? join(root, dirname(file), decodeURIComponent(path.split('?')[0]!)) : join(root, file);
        const broken = !existsSync(resolved)
          ? `${target} does not exist`
          : anchor && statSync(resolved).isFile() && /\.mdx?$/.test(resolved) && !markdownAnchors(resolved).has(anchor)
            ? `${target}: no heading with that anchor`
            : undefined;
        if (broken) found.push({ code: 'LN001', level: 'error', file, line: i + 1, message: `link to ${broken}` });
      }
    });
  }
  return { checked, found };
}

/** Every link, asset, form target and fragment in the built HTML must lead to something. */
export function checkBuiltLinks(dist: string): { checked: number; pages: number; found: Finding[] } {
  const pages = globSync('**/*.html', { cwd: dist }).sort();
  const ids = new Map<string, Set<string>>();
  const idsOf = (page: string) => {
    let set = ids.get(page);
    if (!set) {
      const html = readFileSync(join(dist, page), 'utf8');
      ids.set(page, (set = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!))));
    }
    return set;
  };
  const found: Finding[] = [];
  let checked = 0;
  for (const page of pages) {
    const html = readFileSync(join(dist, page), 'utf8');
    for (const [, value = ''] of html.matchAll(/\s(?:href|src|action|component-url|renderer-url)="([^"]*)"/g)) {
      let url = value.replaceAll('&amp;', '&');
      if (url === SITE || url.startsWith(`${SITE}/`)) url = url.slice(SITE.length) || '/';
      if (/^([a-z][a-z\d+.-]*:|\/\/)/i.test(url)) continue;
      checked++;
      const [path = '', fragment] = url.split('#');
      const clean = decodeURIComponent(path.split('?')[0]!);
      const absolute = !clean ? page : clean.startsWith('/') ? clean.slice(1) : normalize(join(dirname(page), clean));
      const target = absolute === '' || absolute.endsWith('/') ? `${absolute}index.html` : absolute;
      const broken = !existsSync(join(dist, target))
        ? `${value} leads to nothing`
        : // The playground reads its `#…` as a share payload (language + base64url code), not an anchor.
          fragment && target.endsWith('.html') && target !== 'play/index.html' && !idsOf(target).has(decodeURIComponent(fragment))
          ? `${value} has no matching id`
          : undefined;
      if (broken) found.push({ code: 'LN001', level: 'error', file: `dist/${page}`, message: broken });
    }
  }
  return { checked, pages: pages.length, found };
}

export async function checkExternalLinks(corpus: Corpus): Promise<{ checked: number; found: Finding[] }> {
  const uses = new Map<string, string>();
  for (const page of corpus.pages) {
    for (const source of page.data.sources ?? []) uses.set(source.url, page.file);
    for (const link of page.body.links) if (/^https?:/.test(link.url)) uses.set(link.url, page.file);
  }
  const queue = [...uses];
  const found: Finding[] = [];
  const worker = async () => {
    for (let next = queue.pop(); next; next = queue.pop()) {
      const [url, file] = next;
      try {
        const response = await fetch(url, {
          headers: { 'user-agent': 'docs-linkcheck' },
          signal: AbortSignal.timeout(20_000),
        });
        await response.body?.cancel();
        if (!response.ok) found.push({ code: 'LN002', level: 'error', file, message: `${url} answered ${response.status}` });
      } catch (error) {
        found.push({ code: 'LN002', level: 'error', file, message: `${url}: ${error instanceof Error ? error.message : error}` });
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return { checked: uses.size, found };
}
