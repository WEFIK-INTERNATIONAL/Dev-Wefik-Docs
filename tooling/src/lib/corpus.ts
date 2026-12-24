/** Loads every page and vocabulary into memory, parsed but not yet judged. */
import { globSync, lstatSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import type { PageFrontmatter } from '../generated/page.ts';
import { parseBody, type Body } from './body.ts';
import { findRoot } from './root.ts';
import { loadVocab, type Vocab } from './vocab.ts';
import { parseYaml } from './yaml.ts';

export interface Page {
  /** Repository-relative path. */
  file: string;
  source: string;
  /** Unvalidated. The rules check it before anything relies on its shape. */
  data: PageFrontmatter;
  /** Set when the frontmatter is missing or is not YAML; `data` is then empty. */
  frontmatterError?: string;
  body: Body;
  /** Public URL path. The page type is deliberately not part of it. */
  url: string;
}

export interface Corpus {
  root: string;
  vocab: Vocab;
  pages: Page[];
}

export const pageUrl = (data: Pick<PageFrontmatter, 'domain' | 'topic' | 'slug'>): string =>
  `/${data.domain}/${data.topic}/${data.slug}/`;

/** Drafts and pages in review appear in previews only. */
export const isPublic = (status: PageFrontmatter['status']): boolean =>
  status !== 'draft' && status !== 'review';

export const readPage = (root: string, file: string): Page =>
  parsePage(file, readFileSync(join(root, file), 'utf8'));

export function parsePage(file: string, text: string): Page {
  const source = text.replaceAll('\r\n', '\n');
  const matter = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source);
  let data = {} as PageFrontmatter;
  let frontmatterError: string | undefined;
  try {
    if (!matter) throw new Error('no frontmatter between --- lines at the top of the file');
    const parsed = parseYaml(matter[1]!);
    if (!parsed || typeof parsed !== 'object') throw new Error('frontmatter is not a set of fields');
    data = parsed as PageFrontmatter;
  } catch (error) {
    frontmatterError = (error instanceof Error ? error.message : String(error)).split('\n')[0]!;
  }
  const body = parseBody(source, relative('content', dirname(file)));
  return { file, source, data, frontmatterError, body, url: pageUrl(data) };
}

/** Where a file that an example `requires` is. Only a plain file in the page's own folder counts: no path, no link. */
export function fileBeside(root: string, page: string, name: string): string | undefined {
  const path = join(root, dirname(page), name);
  return name === basename(name) && lstatSync(path, { throwIfNoEntry: false })?.isFile() ? path : undefined;
}

// ponytail: reads the whole corpus for one-file checks, because related[] needs it. Fine to a few
// thousand pages; past that, cache an index of ids and entities keyed by file hash.
export function loadCorpus(root = findRoot()): Corpus {
  const files = globSync('content/**/*.mdx', { cwd: root }).sort();
  return { root, vocab: loadVocab(root), pages: files.map((file) => readPage(root, file)) };
}
