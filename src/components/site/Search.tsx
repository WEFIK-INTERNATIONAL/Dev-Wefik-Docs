/** Tier 1 search: Pagefind, in the browser, offline included. JS budget: 35 KB gzipped with Preact. */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { findSymbols, rank, type Hit, type SymbolHit } from '@/lib/rank.ts';

export interface SearchLabels {
  search: string;
  domain: string;
  type: string;
  any: string;
  results: string;
  oneResult: string;
  noResults: string;
  tryDomains: string;
  request: string;
  failed: string;
  notDocumented: string;
  alsoCalled: string;
  unverified: string;
  keys: string;
}

interface Props {
  labels: SearchLabels;
  types: Record<string, string>;
  domains: Record<string, string>;
  requestUrl: string;
  /** Read the query from the address bar and keep it there. */
  page?: boolean;
}

interface Result extends Hit {
  excerpt: string;
  place: string;
}

interface PagefindResult {
  score: number;
  data(): Promise<{ url: string; excerpt: string; meta: Record<string, string> }>;
}
interface Pagefind {
  options(options: object): Promise<void>;
  init(): Promise<void>;
  search(query: string, options: object): Promise<{ results: PagefindResult[] }>;
}

/** Loads something once. After a failure the next call tries again, so that one lost request does not end search. */
function once<T>(load: (attempt: number) => Promise<T>): () => Promise<T> {
  let attempt = 0;
  let pending: Promise<T> | undefined;
  return () =>
    (pending ??= load(attempt++).catch((error) => {
      pending = undefined;
      throw error;
    }));
}
const loadEngine = once(async (attempt) => {
  // A variable, so the bundler leaves the import to the browser. Browsers remember an address that failed.
  const path = `/pagefind/pagefind.js${attempt ? `?${attempt}` : ''}`;
  const pagefind = (await import(/* @vite-ignore */ path)) as Pagefind;
  // Its worker is another 12 KB of script, which the payload budget has no room for.
  await pagefind.options({ noWorker: true, excerptLength: 24, ranking: { metaWeights: { title: 5, names: 8, covers: 3 } } });
  await pagefind.init();
  return pagefind;
});
const loadSymbols = once<SymbolHit[]>(async () => (await fetch('/search/symbols.json')).json());
/** What a search needs. Called as soon as the reader opens search, before the first letter. */
export const loadSearch = () => Promise.all([loadEngine(), loadSymbols()]);

export default function Search({ labels, types, domains, requestUrl, page = false }: Props) {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('');
  const [type, setType] = useState('');
  const [results, setResults] = useState<Result[]>();
  const [symbols, setSymbols] = useState<SymbolHit[]>([]);
  const [failed, setFailed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // Layout effects, because the ordinary kind waits until the screen has been repainted, and on a slow device
  // that takes long enough to notice.
  useLayoutEffect(() => {
    // Text typed before the script arrived is still in the box.
    setQuery((page && new URLSearchParams(location.search).get('q')) || input.current?.value || '');
    input.current?.focus();
  }, []);

  useLayoutEffect(() => {
    let stale = false;
    const text = query.trim();
    if (page) history.replaceState(null, '', text ? `?q=${encodeURIComponent(text)}` : location.pathname);
    if (!text) {
      setResults(undefined);
      setSymbols([]);
      return;
    }
    const search = async () => {
      try {
        const [pagefind, all] = await loadSearch();
        if (stale) return;
        const operators = findSymbols(text, all);
        // Pagefind drops punctuation, so a bare operator is searched by its name instead.
        const words = /[\p{L}\p{N}]/u.test(text) ? text : (operators[0]?.names[0] ?? text);
        const filters = { ...(domain && { domain }), ...(type && { type }) };
        const { results: found } = await pagefind.search(words, { filters });
        const hits = await Promise.all(
          found.slice(0, 20).map(async (result): Promise<Result> => {
            const { url, excerpt, meta } = await result.data();
            const list = (key: string) => (meta[key] ?? '').split(/\s+/).filter(Boolean);
            return {
              url, excerpt, score: result.score, title: meta.title ?? url, type: meta.type ?? '', place: meta.place ?? '',
              confidence: meta.confidence ?? 'unverified', lifecycle: meta.lifecycle ?? 'current', names: list('names'), covers: list('covers'),
            };
          }),
        );
        if (stale) return;
        setSymbols(operators);
        setResults(rank(words, hits));
        setFailed(false);
      } catch {
        if (!stale) setFailed(true);
      }
    };
    void search();
    return () => {
      stale = true;
    };
  }, [query, domain, type]);

  /** Enter in the box opens the first result. Without one, the form around the box leads to the search page. */
  const onEnter = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return;
    const first = root.current!.querySelector<HTMLElement>('a[data-result]');
    if (first || !query.trim()) event.preventDefault();
    first?.click();
  };

  /** Arrow keys walk from the box through the results and back. Enter follows the focused link. */
  const onKeyDown = (event: KeyboardEvent) => {
    const dialog = root.current!.closest('dialog');
    if (event.key === 'Escape' && dialog) {
      // Left alone, a browser clears the box first and closes the dialog on the second press.
      event.preventDefault();
      dialog.close();
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    if ((event.target as Element).tagName === 'SELECT') return;
    const stops = [input.current!, ...root.current!.querySelectorAll<HTMLElement>('a[data-result]')];
    const next = stops[stops.indexOf(event.target as HTMLElement) + (event.key === 'ArrowDown' ? 1 : -1)];
    if (next) {
      event.preventDefault();
      next.focus();
    }
  };

  const total = (results?.length ?? 0) + symbols.length;
  const select = (label: string, value: string, set: (value: string) => void, options: Record<string, string>) => (
    <label>
      {label}{' '}
      <select value={value} onChange={(event) => set(event.currentTarget.value)}>
        <option value="">{labels.any}</option>
        {Object.entries(options).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );

  return (
    <div class="search" ref={root} onKeyDown={onKeyDown}>
      <label class="search-label">
        {labels.search}
        <input
          ref={input} type="search" name="q" autofocus autocomplete="off" autocapitalize="off" spellcheck={false}
          value={query} onInput={(event) => setQuery(event.currentTarget.value)} onKeyDown={onEnter}
        />
      </label>
      <div class="search-filters">
        {select(labels.domain, domain, setDomain, domains)}
        {select(labels.type, type, setType, types)}
        <span class="meta">{labels.keys}</span>
      </div>
      <p class="search-status" role="status">
        {failed ? labels.failed : results && (total === 1 ? labels.oneResult : total ? labels.results.replace('{n}', String(total)) : labels.noResults)}
      </p>
      <ul class="results">
        {symbols.map((entry) => (
          <li key={entry.symbol}>
            {entry.entity ? <a href={entry.entity.url} data-result><code>{entry.symbol}</code> {entry.names[0]}</a> : <strong><code>{entry.symbol}</code> {entry.names[0]}</strong>}
            <span class="meta">
              {entry.scope.join(', ')}{entry.names.length > 1 && ` · ${labels.alsoCalled} ${entry.names.slice(1).join(', ')}`}
              {!entry.entity?.documented && <> <span class="badge">{labels.notDocumented}</span></>}
            </span>
          </li>
        ))}
        {results?.map((hit) => (
          <li key={hit.url}>
            <a href={hit.url} data-result>{hit.title}</a>
            <span class="meta">
              {types[hit.type]} · {hit.place}
              {hit.confidence === 'unverified' && <> <span class="badge confidence-unverified">! {labels.unverified}</span></>}
            </span>
            <p dangerouslySetInnerHTML={{ __html: hit.excerpt }} />
          </li>
        ))}
      </ul>
      {results && total === 0 && !failed && (
        <div>
          <p>{labels.tryDomains}</p>
          <ul>{Object.entries(domains).map(([id, name]) => <li key={id}><a href={`/${id}/`}>{name}</a></li>)}</ul>
          <p><a href={`${requestUrl}&subject=${encodeURIComponent(query.trim())}`}>{labels.request}</a></p>
        </div>
      )}
    </div>
  );
}
