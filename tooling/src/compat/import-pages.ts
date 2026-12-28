/**
 * Applies the BCD importer (./bcd.ts) to pages: for a JavaScript reference page, look up its entity
 * in browser-compat-data, map the support into compat rows, keep the spec-sourced rows, and splice
 * the result back into the frontmatter. `importForPage` is pure over (text, entity, bcd); `runImport`
 * is the file-walking entry the `wefik compat` command calls.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadCorpus } from '../lib/corpus.ts';
import type { Finding } from '../validate/rules.ts';
import { parseYaml } from '../lib/yaml.ts';
import { isValidVersion, type Target } from './versions.ts';
import { bcdPath, mergeCompat, renderCompatBlock, spliceCompatBlock, supportToTargets, type CompatRow } from './bcd.ts';

type BcdNode = Record<string, unknown>;
type IsValid = (target: string, version: string) => boolean;

export interface PageImport {
  text: string;
  imported: CompatRow[];
  skipped: { target: string; reason: string }[];
  note?: string;
}

/** One page's compat block, rebuilt from BCD. Returns the text unchanged, with a note, when BCD is silent. */
export function importForPage(source: string, entityId: string, bcd: BcdNode, isValid: IsValid): PageImport {
  const unchanged = (note: string): PageImport => ({ text: source, imported: [], skipped: [], note });

  const hash = entityId.indexOf('#');
  if (hash === -1) return unchanged(`entity "${entityId}" names no member`);
  const seg = entityId.slice(0, hash).split('/').pop() ?? '';
  const name = entityId.slice(hash + 1);

  const builtins = ((bcd.javascript as BcdNode | undefined)?.builtins ?? {}) as BcdNode;
  const className = Object.keys(builtins).find((k) => k !== '__compat' && k.toLowerCase() === seg.toLowerCase());
  if (!className) return unchanged(`no BCD builtins entry for "${seg}"`);

  let node: BcdNode | undefined = bcd;
  for (const key of bcdPath(className, name)) node = node?.[key] as BcdNode | undefined;
  const support = (node?.__compat as BcdNode | undefined)?.support as Parameters<typeof supportToTargets>[0] | undefined;
  if (!support) return unchanged(`no BCD entry for ${bcdPath(className, name).join('.')}`);

  const { rows: imported, skipped } = supportToTargets(support, isValid);
  const matter = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source);
  if (!matter) return unchanged('no frontmatter');
  const fm = matter[1]!;
  const data = parseYaml(fm) as { compat?: { targets?: CompatRow[] } } | null;
  const existing = data?.compat?.targets ?? [];
  const newFm = spliceCompatBlock(fm, renderCompatBlock(mergeCompat(existing, imported)));
  return { text: `---\n${newFm}${source.slice(4 + fm.length)}`, imported, skipped };
}

export interface ImportResult {
  changed: string[];
  findings: Finding[];
  summary: string;
}

/** Walk the JavaScript reference pages, rewrite each page's compat from BCD (or, with check, only diff). */
export function runImport(root: string, bcd: BcdNode, opts: { path?: string; check?: boolean } = {}): ImportResult {
  const corpus = loadCorpus(root);
  const isValid: IsValid = (id, version) => {
    const target = corpus.vocab.targets.get(id);
    return target ? isValidVersion({ id, ...(target as object) } as Target, version) : false;
  };

  const changed: string[] = [];
  const findings: Finding[] = [];
  let considered = 0;
  for (const page of corpus.pages) {
    if (page.data.type !== 'reference' || !page.data.topic?.startsWith('javascript/')) continue;
    if (opts.path && !page.file.startsWith(opts.path)) continue;
    const entity = page.data.entities?.[0];
    if (!entity) continue;
    considered++;
    const { text, skipped, note } = importForPage(page.source, entity, bcd, isValid);
    if (note) findings.push({ code: 'CM002', level: 'warning', file: page.file, message: note });
    for (const s of skipped) findings.push({ code: 'CM001', level: 'warning', file: page.file, message: `${s.target}: ${s.reason}` });
    if (text !== page.source) {
      changed.push(page.file);
      if (!opts.check) writeFileSync(join(root, page.file), text);
    }
  }
  const verb = opts.check ? 'would change' : 'changed';
  return { changed, findings, summary: `${considered} JavaScript reference pages examined, ${changed.length} ${verb}` };
}
