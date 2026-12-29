# ADR-0019: A bare ambiguous query ranks by declared prominence; search tests assert retrieval, not a winner

- **Status:** proposed.
- **Date:** 2026-12-29
- **Deciders:** an AI agent found that the browser suite encoded a cross-language ranking opinion, which
  turned the build red when a second `reduce` entity was added; it de-brittled the tests and drafted this
  record for the owner to choose the ranking policy.

## Context

The corpus is multi-language, so one short name documents a different entity in each language: `reduce`
is `Array.prototype.reduce` in JavaScript and `functools.reduce` in Python, and `map`, `filter`, `range`,
`len`, `open`, `sort`, `join` and `format` will each collide the same way as more languages land. The
result ranker (`src/lib/rank.ts`) orders by `[unverified-last, exactness, weighted-relevance]`: for a bare
term that names an entity in several languages, every language's page ties at `exactness` (each documents
the name exactly) and falls through to Pagefind's raw text score, which picks an arbitrary winner — today
Python's `functools.reduce` over JavaScript's `Array.prototype.reduce`. The browser suite had hard-coded
the JavaScript page as the expected first result for the bare query `reduce`, so adding the Python
`functools` family turned the build red: a test asserting a ranking opinion while claiming to test
retrieval. `taxonomy/prominence.yaml` already curates a hand-reviewed 0–100 prominence for the few hundred
entities everyone looks up (it records `array#prototype.reduce: 92`) and is validated by FM009, but
nothing consumes it — it is dead as a ranking signal.

## Decision

Two things, one shipped and one proposed. **Shipped (commit `9b40c66` on main):** the search tests no
longer assert which entity a bare *ambiguous* term resolves to — lookups query only unambiguous forms, and
one invariant asserts that a shared term returns *every* matching entity, order-agnostic, so it holds as
each new language adds its own `reduce` rather than breaking. **Proposed here, and deferred until this ADR
is accepted:** a bare ambiguous query ranks by declared prominence — when `exactness` and verification
tie, the entity with the higher `prominence.yaml` score (falling back to the universe-derived default)
ranks first, so the reader lands on the entity they almost certainly meant rather than an arbitrary one.
That wires `prominence.yaml` into `rank.ts` and the Pagefind index metadata, the one place the file was
built for. Implementation waits because ranking an ambiguous query is a product decision with real
alternatives (below), and because the test change alone makes the build correct — the ranking change is
not needed to unblock anything, so it should not ship ahead of the owner's choice. The honest grounds to
disagree, which a reviewer should weigh: prominence is hand-maintained and biased toward observed (largely
English-language) search demand, so a less-prominent language's reader is sent to the prominent twin
first; an unlisted entity falls back to a derived default that may itself tie; and for a reader who meant
a *different* language, a disambiguation header or a per-domain grouping would serve better than any single
winner.

## Consequences

### Positive
The build no longer encodes a ranking opinion, and cross-language ambiguity is pinned by an invariant
(every matching entity present) that new languages cannot break. If the prominence policy is accepted, a
curated-but-dead data file becomes the deterministic tie-breaker it was written to be, and bare ambiguous
queries stop depending on Pagefind's incidental text score.

### Negative
Prominence is a hand-maintained list — the file's own header warns that one covering thousands of entities
is an unsustainable ranking model maintained by hand. A reader who meant the less-prominent language still
gets the prominent one first. Until the policy is wired, a bare ambiguous term keeps its arbitrary winner;
this is acceptable only because no test and no lookup path now depends on that order.

### Neutral
`prominence.yaml` stays loaded and validated (FM009) whether or not the ranking change ships. This ADR
only decides whether it also feeds ranking.

## Alternatives considered

| Alternative | Why not (for now) |
|---|---|
| Group results by domain for an ambiguous term | More faithful to "the reader may mean any language", but a larger result-list change; worth revisiting if analytics show cross-language overshoot. |
| Show a disambiguation header ("reduce in: JavaScript · Python · …") | Best for a reader who meant a different language, but it is a new result-list mode; defer until a single-winner policy is shown insufficient. |
| Do nothing — keep the arbitrary winner | Rejected: "arbitrary" is the wrong answer for a multi-language reference, and the next shared name re-breaks any test that asserts a winner. |

## Reversal

Cheap. The ranking policy is one sort key added to `rank.ts` plus one meta field carried through the
index; reverting is deleting them. The test change stands regardless of which policy is chosen, because it
asserts presence, not order.

## Trigger for revisiting

Revisit if `prominence.yaml` must exceed a few hundred entries to keep ambiguous queries sensible (it has
become a hand-maintained ranking model), or if search analytics show readers of a less-prominent language
routinely click past the prominent twin for a shared term — either means a single prominent winner is the
wrong model and a disambiguation UI is the better answer.
