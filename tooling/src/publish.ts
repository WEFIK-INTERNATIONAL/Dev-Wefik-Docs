/**
 * The two locks between a drafted corpus and a visible site (the owner holds the third: setting
 * `licence_verified`). Neither fabricates: the gate only counts, and publish only flips a status for a
 * page whose facts already re-derive (ADR-0016) and whose sources a person has already licence-cleared.
 */
import { isPublic } from './lib/corpus.ts';
import { reproduces, type Source } from './lib/vocab.ts';
import { renderCompatBlock, type CompatRow } from './compat/bcd.ts';

/** The page types a reader comes to read. A domain or topic landing page is not one of them. */
const CONTENT_TYPES = new Set(['reference', 'concept', 'guide', 'recipe', 'cheatsheet', 'tutorial']);

export interface GateCorpus {
  pages: { data: { type: string; status: string } }[];
}

/**
 * The production build must refuse a site with zero published content pages. `pnpm build` drops drafts,
 * so a corpus that is all drafts builds a hollow site that looks identical to a working one — the bug
 * that hid the empty site through many green merges. A preview build is exempt: showing drafts is its job.
 */
export function emptySiteGate(
  corpus: GateCorpus,
  preview: boolean,
): { publishedContent: number; draftsExcluded: number; ok: boolean; message: string } {
  const content = corpus.pages.filter((p) => CONTENT_TYPES.has(p.data.type));
  const publishedContent = content.filter((p) => isPublic(p.data.status as Parameters<typeof isPublic>[0])).length;
  const draftsExcluded = content.length - publishedContent;
  return {
    publishedContent,
    draftsExcluded,
    ok: preview || publishedContent > 0,
    message: `${publishedContent} published, ${draftsExcluded} drafts excluded`,
  };
}

export interface PublishCorpus {
  vocab: { sources: Map<string, Source> };
  pages: {
    file: string;
    data: { status?: string; sources?: { id: string }[]; compat?: { targets?: { source?: string | null }[] } };
  }[];
}

export interface PublishPlan {
  /** Machine-ready pages whose every cited source is licence-cleared (Mode A exempt, or verified B/C). */
  publish: string[];
  /** Machine-ready pages held back because a reproduction source is not licence_verified, and which. */
  refused: { file: string; reason: string }[];
}

/**
 * Of the machine-ready `files`, which may publish and which the licence gate holds back. A page is
 * refused — loudly, naming the source — when it cites a reproduction-mode (B/C) source a person has not
 * verified (ADR-0017). Publish NEVER clears that flag; only a person does. A Mode A citation is exempt.
 */
export function planPublish(corpus: PublishCorpus, files: string[]): PublishPlan {
  const byFile = new Map(corpus.pages.map((p) => [p.file, p]));
  const publish: string[] = [];
  const refused: { file: string; reason: string }[] = [];
  for (const file of files) {
    const page = byFile.get(file);
    if (!page) continue;
    const cited = new Set<string>();
    for (const row of page.data.compat?.targets ?? []) if (row.source) cited.add(row.source);
    for (const s of page.data.sources ?? []) cited.add(s.id);
    const blocking = [...cited].filter((id) => {
      const entry = corpus.vocab.sources.get(id);
      return !!entry && reproduces(entry.mode) && !entry.licence_verified;
    });
    if (blocking.length) {
      refused.push({
        file,
        reason: `cites unverified reproduction source${blocking.length > 1 ? 's' : ''}: ${blocking.join(', ')} — a person must set licence_verified before it can publish`,
      });
    } else {
      publish.push(file);
    }
  }
  return { publish, refused };
}

/** What a machine-tier publish records on a page: the check's date and the pinned versions it ran against. */
export interface Attestation {
  last_verified: string;
  verified_against: string[];
  verified_by: string;
}

/**
 * Flip one page's frontmatter from draft to published, recording the machine check's own attestation —
 * never a bare `new Date()`. A date that says "verified" must mean a check ran, so the caller passes the
 * date and pinned versions from the extraction it just re-ran, not today's date. Idempotent-safe: only a
 * `draft`/`review` page is touched. `confidence` is left exactly as it was (ADR-0016: machine covers
 * facts, not prose), so a facts-only page keeps `unverified` until a person reads its prose.
 */
export function publishText(text: string, at: Attestation): string {
  const list = at.verified_against.map((v) => `\n  - "${v}"`).join('');
  return text
    .replace(/^status:\s*"?(draft|review)"?\s*$/m, 'status: published')
    .replace(/^last_verified:\s*null\s*$/m, `last_verified: "${at.last_verified}"`)
    .replace(/^verified_against:\s*\[\]\s*$/m, `verified_against:${list || ' []'}`)
    .replace(/^verified_by:\s*null\s*$/m, `verified_by: "${at.verified_by}"`);
}

/**
 * The runtimes a page's executed examples ran against (`<Example target="…">`), de-duplicated. These are
 * the honest `verified_against` for a machine-tier publish: a published page must say what it was verified
 * against (FM002), and for a facts-only page that is the runtime the examples re-run in, not a person's note.
 */
export function exampleTargets(text: string): string[] {
  return [...new Set([...text.matchAll(/<Example\b[^>]*\btarget="([^"]+)"/g)].map((m) => m[1]!))];
}

/**
 * The versions a page's facts were extracted from, read from each source's pinned_ref (e.g. cpython
 * "v3.14.0, Lib/functools.py" -> "cpython@3.14.0"). These belong in verified_against beside the example
 * runtimes: the attestation must name the fact baseline, not only the runtime an example happened to
 * target — otherwise a 3.12 example on a 3.14-sourced page reads as if the signature itself were 3.12.
 */
export function sourceVersions(sources: { id: string; pinned_ref?: string }[]): string[] {
  const out: string[] = [];
  for (const s of sources) {
    const m = /(\d+\.\d+(?:\.\d+)?)/.exec(s.pinned_ref ?? '');
    if (m) out.push(`${s.id}@${m[1]}`);
  }
  return [...new Set(out)];
}

/**
 * Ensure the compat block lists every required target for the topic. A target with no machine source gets
 * a `since: null` row that says, in a note, that support is not verified — the honest deferral CV006 asks
 * for and ADR-0021 sanctions, never an invented version. Pages already covering their targets are untouched.
 */
export function coverRequiredTargets(text: string, existing: CompatRow[], required: string[]): string {
  const have = new Set(existing.map((t) => t.target));
  const missing = required.filter((t) => !have.has(t));
  if (!missing.length) return text;
  const added: CompatRow[] = missing.map((target) => ({
    target,
    since: null,
    notes: 'Support not verified by the machine tier; deferred until a machine source covers this target (ADR-0021).',
  }));
  // Append-only: keep every existing row verbatim (its source and notes intact) and add just the new rows.
  const lines = text.split('\n');
  const block = renderCompatBlock(added).replace(/\n$/, '').split('\n');
  const start = lines.findIndex((l) => l === 'compat:');
  if (start === -1) {
    // No compat block at all: insert a whole one (header + the missing rows) before the frontmatter's close,
    // so the required targets are never left uncovered (a published page must cover them, CV006).
    const fmEnd = lines.indexOf('---', 1);
    if (fmEnd === -1) return text;
    lines.splice(fmEnd, 0, ...block);
    return lines.join('\n');
  }
  // An empty inline `targets: []` cannot carry appended block rows — make it a block mapping first, or the
  // result (`targets: []` followed by `- target:` items) is invalid YAML (a scaffolded page starts this way).
  if (lines[start + 1]?.trim() === 'targets: []') lines[start + 1] = lines[start + 1]!.replace('targets: []', 'targets:');
  let end = start + 1;
  while (end < lines.length && /^\s/.test(lines[end]!)) end++; // the indented targets block, up to a blank/top-level line
  lines.splice(end, 0, ...block.slice(2)); // drop the 'compat:' + '  targets:' header; append just the new rows
  return lines.join('\n');
}

/** Reverse {@link publishText}: a machine-tier publish leaves no trace a person's verification would. */
export function unpublishText(text: string): string {
  return text
    .replace(/^status:\s*published\s*$/m, 'status: draft')
    .replace(/^last_verified:\s*"[^"]*"\s*$/m, 'last_verified: null')
    .replace(/^verified_against:(?:\n {2}- "[^"]*")+\s*$/m, 'verified_against: []')
    .replace(/^verified_by:\s*"[^"]*"\s*$/m, 'verified_by: null');
}

/**
 * A person signs off a published, machine-extracted page: `confidence: unverified` -> `verified`, the machine
 * attestation (verified_by, last_verified) replaced by the person's own handle and the day they checked it.
 * This, and only this, makes a page indexable (ADR-0022; `indexable()` in src/lib/data.ts). Facts are never
 * rewritten — verification is a person vouching for prose that already re-derives, not a re-extraction.
 * Returns the text unchanged unless it is a published page whose confidence is `unverified`.
 */
export function verifyText(text: string, by: string, on: string): string {
  if (!/^status:\s*published\s*$/m.test(text) || !/^confidence:\s*unverified\s*$/m.test(text)) return text;
  return text
    .replace(/^confidence:\s*unverified\s*$/m, 'confidence: verified')
    .replace(/^last_verified:\s*(?:"[^"]*"|null)\s*$/m, `last_verified: "${on}"`)
    .replace(/^verified_by:\s*(?:"[^"]*"|null)\s*$/m, `verified_by: "${by}"`);
}
