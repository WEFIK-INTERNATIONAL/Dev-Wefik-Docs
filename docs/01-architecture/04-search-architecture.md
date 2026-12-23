# Search architecture

Search is the primary interface. Most readers never see the homepage — they arrive from a search
engine or type into our search box. If lookup is slow or imprecise, nothing else about the
project matters.

**Benchmark:** DevDocs. If our lookup is slower or less precise than DevDocs for an exact entity
name, we have failed at the thing developers do most.

## Two tiers

| | Tier 1 — Static | Tier 2 — Hosted |
|---|---|---|
| Engine | Pagefind | Typesense or Orama Cloud |
| Runs | In the browser | At the edge |
| Needs network | No (after first load) | Yes |
| Latency target | < 50ms | < 150ms p95 |
| Typo tolerance | Minimal | Full |
| Ranking control | Limited | Full |
| Cost | Zero | Per-query |
| Availability | Always, offline included | Degrades to Tier 1 |

Tier 1 ships in Phase 0 and is **never removed**. It is the floor: search must work offline, on
a bad connection, and if the hosted provider is down or we stop paying for it.

Tier 2 arrives in Phase 2 and handles typo tolerance, synonyms, long-tail natural-language
queries and ranking experiments. The UI treats it as an enhancement — if it errors or times out
at 300ms, results come from Tier 1 and the reader is not shown an error.

## Query types

Four distinct behaviours behind one input. Conflating them is why most documentation search
feels bad.

| Type | Example | Strategy |
|---|---|---|
| **Exact entity** | `Array.prototype.reduce`, `SIGKILL`, `pg_dump` | Must be rank 1. Exact-match boost, prefix match on entity names, no fuzzing applied first |
| **Partial / fuzzy** | `redcue`, `array reduse` | Typo tolerance (Tier 2), trigram fallback |
| **Natural language** | `how do I sum an array in js` | Intent routing to guides/recipes; semantic reranking (Tier 2) |
| **Syntax fragment** | `=>`, `::`, `<=>`, `?.` | Symbol-aware tokenisation — critical and usually broken elsewhere |

### Symbol tokenisation

Standard tokenisers discard `=>`, `::`, `?.`, `<=>`, `|>`, `&&`. Developers search for these
constantly. We maintain a **symbol dictionary** in `taxonomy/symbols.yaml` mapping operators and
punctuation sequences to their canonical entities, and index them as explicit searchable terms
with their language scope.

This is a small amount of work that no competitor does well, and it produces a visibly better
experience on the first query an expert tries.

## Ranking

Ranking signals, in order of weight:

1. **Exact name match** on entity — dominant
2. **Page type match to inferred intent** — "how to" → guide/recipe; bare symbol → reference, and
   the concept that explains it when there is no reference
3. **Verification status** — `verified` outranks `inferred` outranks `unverified`
4. **Currency** — fresher `last_verified` ranks higher, same everything else
5. **Lifecycle** — `current` > `maintenance` > `legacy` > `historical`
6. **Domain affinity** — a reader filtered to Python stays in Python
7. **Entity prominence** — a hand-curated prominence score for the few hundred entities everyone
   looks up, maintained in `taxonomy/prominence.yaml`

Signals 3 and 5 are the interesting ones. **An unverified page must not outrank a verified one**,
and a historical page must never be the top result for a current-practice query. Both are
ranking expressions of the trust model, and both are easy to get wrong by accident.

**Hard rule:** pages with `confidence: unverified` throughout never appear in the top 10 unless
they are the only results. Tracked as an anti-metric.

## Filters and scopes

Available in the UI and in the API:

- Domain (11)
- Page type (6)
- Target + version — "only show what is true for Python 3.9"
- Lifecycle
- Verification status
- Has runnable examples

The **target + version filter** is the one no competitor offers and it falls out of the compat
model for free. A reader on Node 18 should be able to ask the corpus what is true for Node 18.

## Keyboard-first UX

Taken directly from DevDocs because it is correct:

| Key | Action |
|---|---|
| `/` or `k` | Focus search |
| `↑` `↓` | Navigate results |
| `Enter` | Open |
| `Tab` | Cycle filters |
| `Esc` | Close |
| `g` then `d` | Go to domain index |

Results appear as you type, with no debounce beyond one animation frame on Tier 1. Perceived
instantaneity *is* the feature.

## Search API

Tier 2 is exposed at `/api/v1/search` so tools and agents can query the corpus without scraping.
See [`05-api-architecture.md`](05-api-architecture.md). Response includes the same provenance
metadata as page JSON, so a consuming system never has to make a second call to find out
whether an answer is trustworthy.

## Zero-result handling

A zero-result search is a content-strategy signal, not just a UX problem:

1. Suggest taxonomy-nearest topics
2. Offer cross-ecosystem equivalents via `equivalent_in`
3. Offer to open a content request issue, pre-filled
4. **Log the query** (aggregate, no reader identity) into the coverage gap report

Queries that repeatedly return nothing become the highest-priority entries in the coverage map.
This is the cheapest content-prioritisation input available, and it comes for free.

## Index freshness

| Tier | Rebuild | Lag |
|---|---|---|
| Tier 1 | Every deploy, from built output | 0 |
| Tier 2 | Post-deploy push | < 5 min |

Tier 1 cannot go stale by construction, because it is generated from the artefact being served.
That property is worth more than any feature Tier 2 adds.

---

*Next: [API architecture](05-api-architecture.md).*
