/**
 * Grades pages against docs/06-governance/02-quality-bar.md.
 *
 * Only what a machine can decide is decided here. Criteria that need judgement are listed as such,
 * so a page never looks finished because a check was impossible.
 */
import { CONFIDENCE, checkPage, entityStatus } from '../validate/rules.ts';
import { isPublic, type Corpus, type Page } from '../lib/corpus.ts';

export type Level = 'reference' | 'publishable' | 'stub' | 'draft';

export interface Grade {
  page: Page;
  level: Level;
  /** What to change, phrased as tasks. Empty means reference grade. */
  missing: string[];
  /** What only a person can confirm. */
  judgement: string[];
}

/** docs/02-content/02-page-types.md. Cheatsheets are bound by density, not length. */
export const LENGTH: Record<string, [number, number] | undefined> = {
  reference: [300, 3000],
  concept: [800, 5000],
  guide: [500, 2500],
  tutorial: [1000, 6000],
  recipe: [100, 600],
};
const PRIMARY = ['spec', 'rfc', 'source-code', 'release-notes', 'standard'];

const JUDGEMENT: Record<string, string[]> = {
  reference: ['The signature matches the source', 'Every documented error condition is listed'],
  concept: ['The mechanism is explained, not only compared to something', 'Limits and failure modes are stated'],
  guide: ['Every step has an outcome the reader can see', 'Failure modes quote the real error messages'],
  tutorial: ['It teaches current best practice', 'Someone other than the author completed it from start to finish'],
  recipe: ['The caveats cover when not to use this'],
  cheatsheet: ['It is as easy to scan as devhints'],
};

const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

export function isStale(corpus: Corpus, data: Page['data'], now = new Date().toISOString().slice(0, 10)): boolean {
  const limit = corpus.vocab.domains.get(data.domain)?.stalenessDays;
  return !!data.last_verified && !!limit && data.lifecycle !== 'historical' && days(data.last_verified, now) > limit;
}

export function gradePage(corpus: Corpus, page: Page): Grade {
  const { data, body } = page;
  const missing: string[] = [];
  const need = (ok: unknown, task: string) => {
    if (!ok) missing.push(task);
  };

  for (const finding of checkPage(corpus, page)) {
    missing.push(`fix ${finding.code}${finding.line ? ` (line ${finding.line})` : ''}: ${finding.message}`);
  }
  if (page.frontmatterError) return { page, level: 'draft', missing, judgement: [] };

  const authors = (data.contributors ?? []).filter((c) => c.role === 'author');
  need(data.last_verified, 'have a verifier check it against its sources and set last_verified');
  need(!isStale(corpus, data), `re-verify it: last_verified ${data.last_verified} is past the ${data.domain} threshold`);
  need(data.verified_against?.length, 'set verified_against to the exact versions checked, such as node@22.9.0');
  need(data.verified_by && !(authors.length === 1 && authors[0]!.handle === data.verified_by), 'set verified_by to a person who is not the sole author');
  need(data.confidence === 'verified', `raise confidence from ${data.confidence} to verified, once a person has checked every claim`);
  need(isPublic(data.status), `move status from ${data.status} to published, once reviewed`);
  need((data.sources ?? []).some((s) => PRIMARY.includes(s.type)), 'cite at least one primary source: a spec, RFC, source code or release notes');
  need(data.related?.length, 'add related entries');
  if (data.type !== 'cheatsheet') {
    need(body.codes.some((code) => code.example && (code.verify === 'run' || code.verify === 'parse')), 'add an example with verify="run" or verify="parse"');
  }
  const range = LENGTH[data.type];
  if (range) {
    need(body.words >= range[0], `expand it: ${body.words} words, and a ${data.type} page needs at least ${range[0]}`);
    need(body.words <= range[1], `split it: ${body.words} words, over the ${range[1]} limit for a ${data.type} page`);
  }
  for (const block of body.blocks) {
    const own = block.props.confidence;
    need(own === undefined || own === CONFIDENCE.at(-1), `verify the ${block.type} block on line ${block.line}, now "${String(own)}"`);
  }

  if (data.type === 'reference') {
    const examples = body.codes.filter((code) => code.example).length;
    need(examples >= 2, `add a realistic example next to the minimal one (${examples} present)`);
    need(body.blocks.some((b) => b.type === 'errors'), 'add an <Errors> block');
    const main = body.blocks.find((b) => b.type === 'params');
    for (const row of (main?.props.data as Record<string, string>[] | undefined) ?? []) {
      need(row.required, `say whether parameter "${row.name}" is required`);
      need(row.required !== 'false' || row.default !== undefined, `state the default of optional parameter "${row.name}"`);
    }
  }
  if (data.type === 'tutorial') {
    need((data.prerequisites ?? []).some((p) => /\d/.test(p)), 'name versions in the prerequisites');
  }
  if (data.type === 'cheatsheet') {
    const bare = (data.covers ?? []).filter(
      (id) => entityStatus(corpus, id) === 'known' && !corpus.pages.some((p) => p.data.type === 'reference' && p.data.entities?.includes(id)),
    );
    need(!bare.length, `link every item to its reference page. No page yet for: ${bare.map((id) => id.split('#')[1]).join(', ')}`);
  }

  let level: Level = 'draft';
  if (isPublic(data.status)) {
    if (!missing.length) level = 'reference';
    else if (data.confidence !== 'unverified' && data.sources?.length && (!range || body.words >= range[0])) level = 'publishable';
    else level = 'stub';
  }
  return { page, level, missing, judgement: JUDGEMENT[data.type] ?? [] };
}
