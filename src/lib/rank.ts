/** Ordering of search results, kept apart from the interface so it can be tested on its own. */
export interface Hit {
  url: string;
  title: string;
  type: string;
  confidence: string;
  lifecycle: string;
  /** Entity names this page documents, then names it only summarises. */
  names: string[];
  covers: string[];
  /** Text relevance from Pagefind. */
  score: number;
}

export interface SymbolHit {
  symbol: string;
  names: string[];
  scope: string[];
  /** The entity it stands for, when one is declared. `url` is its page, or else its topic. */
  entity?: { name: string; url: string; documented: boolean };
}

const normalise = (text: string) => text.trim().toLowerCase().replace(/\(\)$/, '');
const LIFECYCLE: Record<string, number> = { current: 1, maintenance: 0.9, experimental: 0.8, legacy: 0.6, historical: 0.3 };
const QUESTION = /^(how|what|why|when|which|can|should|do|does|is|are)\b/i;
/** What a question wants, and what a lone term wants: its reference, or else the page that explains it. */
const FOR_QUESTION: Record<string, number> = { guide: 1.5, recipe: 1.5, tutorial: 1.5, concept: 1.5 };
const FOR_TERM: Record<string, number> = { reference: 1.5, concept: 1.3 };

function weight(query: string, hit: Hit): number {
  const text = query.trim();
  const byType = QUESTION.test(text) ? FOR_QUESTION : /\s/.test(text) ? {} : FOR_TERM;
  return (
    hit.score *
    (byType[hit.type] ?? 1) *
    (hit.confidence === 'verified' ? 1 : 0.8) *
    (LIFECYCLE[hit.lifecycle] ?? 1)
  );
}

/** 2 when the page documents exactly this name, 1 when it summarises it, 0 otherwise. */
function exactness(query: string, hit: Hit): number {
  const wanted = normalise(query);
  if ([hit.title, ...hit.names].some((name) => normalise(name) === wanted)) return 2;
  return hit.covers.some((name) => normalise(name) === wanted) ? 1 : 0;
}

/**
 * Unverified pages always come after every other page, whatever they match: a reader must not land
 * on unchecked content while checked content exists. Then exact names, then weighted relevance.
 */
export function rank<T extends Hit>(query: string, hits: T[]): T[] {
  const keys = new Map(
    hits.map((hit) => [hit, [hit.confidence === 'unverified' ? 0 : 1, exactness(query, hit), weight(query, hit)]]),
  );
  return [...hits].sort((a, b) => {
    const [x, y] = [keys.get(a)!, keys.get(b)!];
    return y[0]! - x[0]! || y[1]! - x[1]! || y[2]! - x[2]!;
  });
}

/** Operators in the query, looked up in the dictionary because text search drops punctuation. */
export function findSymbols(query: string, symbols: SymbolHit[]): SymbolHit[] {
  const parts = query.trim().split(/\s+/);
  return symbols.filter((entry) => parts.includes(entry.symbol));
}
