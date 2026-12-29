/**
 * The machine-verification dry run (ADR-0016, proposed). For every reference page it re-derives the
 * facts from source and decides whether the page is "machine-ready": publishable as a facts-only page
 * because every fact it states re-checks on every build. It changes nothing — it only reports the count,
 * so the owner can see what approving the tier would buy before approving it.
 */
import type { CompatRow } from './compat/bcd.ts';
import type { Corpus, Page } from './lib/corpus.ts';
import { reproduces, type Source } from './lib/vocab.ts';
import { probeUniverse } from './probe/probe.ts';
import { signaturesForUniverse } from './probe/signature.ts';

/**
 * Sources whose compat values re-derive mechanically on every build (ADR-0021): BCD, and go-stdlib (the
 * `since` version is read from GOROOT/api/go1*.txt). A human-read spec (ecma262), a hand-inferred note
 * (cpython) or an un-built artifact (rustdoc) is not one of them — those rows are deferred, not machine.
 */
const MACHINE_SOURCES = new Set(['bcd', 'go-stdlib']);

interface VerdictPage {
  source: string;
  data: { compat?: { targets?: CompatRow[] } };
  body: { codes: { example?: boolean; verify?: string }[] };
}

/** Whether a page's facts all re-derive from source, with the reasons any do not. Prose is out of scope. */
export function pageVerdict(page: VerdictPage, extractedSignature: string | null, exists: boolean | 'unchecked'): { machine: boolean; reasons: string[]; compatDeferred: boolean } {
  const reasons: string[] = [];
  // 'unchecked' = no runtime prober ran for this page's language (e.g. Rust, web-platform). It is NOT a
  // failure and must never be reported as absence; the page simply cannot be confirmed machine-ready yet.
  if (exists === 'unchecked') reasons.push('existence not checked — no runtime prober for this language');
  else if (!exists) reasons.push('the entity does not exist in the runtime');
  if (!extractedSignature) {
    reasons.push('no machine-readable signature (unverified)');
  } else {
    const shape = extractedSignature.replace(/^[A-Za-z0-9_$]+/, '').replace(/;\s*$/, '').trim();
    if (shape && !page.source.includes(shape)) reasons.push('the page signature does not match the extracted one');
  }
  // ADR-0016 + ADR-0021: a machine page shows a verified signature AND carries a working (executed) example.
  // A page with no runnable example is not machine-ready — and could not publish (a published page must
  // have one, BK010).
  const examples = page.body.codes.filter((c) => c.example);
  if (!examples.length) reasons.push('no executed example');
  else if (examples.some((c) => c.verify !== 'run')) reasons.push('has an example that is not executed');
  // ADR-0021: compatibility is a deferrable dimension. A row from a non-machine source is DEFERRED (rendered
  // unverified, ADR-0015), not a blocker: it must not hold back a verified signature and a working example.
  const targets = page.data.compat?.targets ?? [];
  const compatDeferred = !targets.length || !targets.every((t) => t.source && MACHINE_SOURCES.has(t.source));
  return { machine: reasons.length === 0, reasons, compatDeferred };
}

export interface Readiness {
  ready: string[];
  blocked: { file: string; reasons: string[] }[];
}

/** Re-derive every reference page's facts (batched per universe) and split them into ready and blocked. */
export function machineReadiness(corpus: Corpus): Readiness {
  const ready: string[] = [];
  const blocked: { file: string; reasons: string[] }[] = [];

  const byTopic = new Map<string, Page[]>();
  for (const page of corpus.pages) {
    if (page.data.type !== 'reference' || !page.data.entities?.length) continue;
    const key = `${page.data.domain}/${page.data.topic}`;
    const list = byTopic.get(key) ?? [];
    list.push(page);
    byTopic.set(key, list);
  }

  for (const [key, pages] of byTopic) {
    const universe = corpus.vocab.universes.get(key);
    if (!universe) {
      for (const page of pages) blocked.push({ file: page.file, reasons: ['no declared universe for its topic'] });
      continue;
    }
    let facts: Map<string, { exists: boolean }>;
    let sigs: Map<string, { signature: string | null; unverified: boolean }>;
    let checked: boolean;
    try {
      const probe = probeUniverse(universe);
      checked = probe.checked;
      facts = new Map(probe.facts.map((f) => [f.name, f]));
      sigs = new Map(signaturesForUniverse(universe).facts.map((s) => [s.name, s]));
    } catch {
      for (const page of pages) blocked.push({ file: page.file, reasons: ['could not reach the runtime to re-derive its facts'] });
      continue;
    }
    for (const page of pages) {
      const name = page.data.entities![0]!.split('#')[1] ?? '';
      const sig = sigs.get(name);
      // When the prober did not run for this language, existence is NOT CHECKED (never assumed absent).
      const existence: boolean | 'unchecked' = checked ? (facts.get(name)?.exists ?? false) : 'unchecked';
      const verdict = pageVerdict(page, sig && !sig.unverified ? sig.signature : null, existence);
      if (verdict.machine) ready.push(page.file);
      else blocked.push({ file: page.file, reasons: verdict.reasons });
    }
  }
  return { ready, blocked };
}

/** The pages and registry the licence dry-run needs: each page's cited sources, and each source's mode. */
export interface LicenceCorpus {
  vocab: { sources: Map<string, Source> };
  pages: { file: string; data: { sources?: { id: string }[]; compat?: { targets?: { source?: string | null }[] } } }[];
}

/**
 * Among `files`, the reproduction-mode (B/C) sources still awaiting a person's licence review, and how
 * many of those pages cite each. A Mode A citation never appears here (ADR-0017), nor does an
 * already-verified source: this is exactly what still stands between a machine-ready page and
 * publication. Sorted by count, so the review that unblocks the most pages reads first.
 */
export function licenceBlockers(corpus: LicenceCorpus, files: string[]): Map<string, number> {
  const ready = new Set(files);
  const blockers = new Map<string, number>();
  for (const page of corpus.pages) {
    if (!ready.has(page.file)) continue;
    const cited = new Set<string>();
    for (const row of page.data.compat?.targets ?? []) if (row.source) cited.add(row.source);
    for (const s of page.data.sources ?? []) cited.add(s.id);
    for (const id of cited) {
      const entry = corpus.vocab.sources.get(id);
      if (entry && reproduces(entry.mode) && !entry.licence_verified) blockers.set(id, (blockers.get(id) ?? 0) + 1);
    }
  }
  return new Map([...blockers].sort((a, b) => b[1] - a[1]));
}
