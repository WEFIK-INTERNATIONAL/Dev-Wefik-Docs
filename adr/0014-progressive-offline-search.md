# ADR-0014: Progressive offline search

- **Status:** accepted.
- **Date:** 2026-12-28
- **Deciders:** the owner set the direction (accept the tradeoff); an AI agent implemented it and drafted this record.

## Context

The service worker precached the entire Pagefind index so a first-time visitor could search the whole
corpus offline ([ADR-0005](0005-two-tier-search.md)). That index grows about 5 KB per page, and
`wefik budget` caps the offline payload at 500 KB (PB004); the corpus reached 451 KB at 192 preview pages
and would breach the cap within a few dozen more. "Cold offline search over the entire corpus" does not
survive a corpus of tens of thousands of pages, and precaching it was blocking every further page.

## Decision

The service worker precaches only the Pagefind runtime (loader, wasm, meta, entry) and the symbol list — a
near-constant payload — and caches the per-page index and fragment files on demand, into the same versioned
shell cache, as a reader fetches them (RFC-0003, item 21). Offline search therefore resolves any query the
reader ran while online; a query never run online degrades gracefully — the page renders from the shell and
reports that it could not search, rather than throwing. Symbol search keeps working offline from the first
visit because the symbol list stays precached. The offline payload no longer grows with the corpus, so
adding pages no longer threatens the budget.

## Consequences

- A first-time visitor who goes offline without searching gets no full-text results until they have searched
  once online; symbol lookups and already-visited pages still work. `tests/e2e/offline.spec.ts` asserts both
  the warmed path and the cold, graceful one.
- PB004 stays meaningful: it now bounds a fixed shell, not an index that grows with the corpus.
