/**
 * The two locks between a drafted corpus and a visible site (the owner holds the third: setting
 * `licence_verified`). Neither fabricates: the gate only counts, and publish only flips a status for a
 * page whose facts already re-derive (ADR-0016) and whose sources a person has already licence-cleared.
 */
import { isPublic } from './lib/corpus.ts';
import { reproduces, type Source } from './lib/vocab.ts';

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

/** Reverse {@link publishText}: a machine-tier publish leaves no trace a person's verification would. */
export function unpublishText(text: string): string {
  return text
    .replace(/^status:\s*published\s*$/m, 'status: draft')
    .replace(/^last_verified:\s*"[^"]*"\s*$/m, 'last_verified: null')
    .replace(/^verified_against:(?:\n {2}- "[^"]*")+\s*$/m, 'verified_against: []')
    .replace(/^verified_by:\s*"[^"]*"\s*$/m, 'verified_by: null');
}
