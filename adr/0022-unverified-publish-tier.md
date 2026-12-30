# ADR-0022: An unverified publish tier, noindex until a person verifies it

- **Status:** proposed.
- **Date:** 2026-12-30
- **Deciders:** an AI agent implemented the rule the owner set out (publish machine-extracted pages as
  `confidence: unverified`, label them loudly, and keep them out of search until a person signs them off)
  and recorded it here for the owner to accept or reject.

## Context

ADR-0016 (machine-verified facts) lets a page publish when its entity exists, its signature re-derives from
a machine source, and its example executes. That is a high bar: it gates on the *example* running, not only
on the facts being imported. It leaves a large body of pages that carry only machine-*extracted* facts — a
signature read from `go doc` or `inspect`, with no runnable example yet — unpublishable, even though every
fact on them was imported or executed, none was written by hand, and the gaps are marked rather than guessed.

The owner's decision is to publish those too, as a tier below the machine tier, on three conditions that keep
the content model's contract intact:

- Every fact is still imported, executed, or quoted. `confidence: unverified` records that no *person* has
  checked the page; it is never licence to write an unsourced claim. A fact with no source is a marked gap.
- The page says so, loudly. A reader must see "not verified by a person" before the content, not a quiet
  badge they can miss.
- A search engine never sees it until a person does. An auto-generated corpus of tens of thousands of
  unverified pages, indexed, would train search engines on unchecked text and put the domain's standing at risk.

## Decision

> We publish machine-extracted pages as `confidence: unverified`. Such a page renders a prominent
> verification banner and carries `<meta name="robots" content="noindex">`; it is excluded from
> `sitemap.xml`. On-site search (Pagefind) still indexes it, so a reader who is already here can find it.
> `indexable(page)` — published, not archived, `confidence: verified` — is the single gate, read by both the
> page `<head>` and the sitemap. A person verifies a page with `wefik verify <id> --by <handle>`, which sets
> `confidence: verified`, `last_verified` and `verified_by`; that, and only that, makes the page indexable.

## Consequences

### Positive
- The knowledge base can grow to its full machine-extractable breadth without waiting on a runnable example
  for every function, and without a human in the loop per page before anything ships.
- The site's search-engine footprint only ever contains pages a person has signed off, so breadth never
  costs standing.
- Verification is a visible, additive queue: each `wefik verify` flips one page into the index.

### Negative
- At launch the sitemap holds only the home and domain roots: 0 of 181 published pages are verified, so for
  now the public, indexable surface is the navigation, not the content. The site depends on volunteer
  verification to earn its search presence back, page by page.
- Two tiers of "published" (machine-verified vs machine-extracted-only) is a subtlety a casual reader of the
  codebase can miss; the banner and `indexable()` are the only load-bearing signals.
- Pagefind indexes unverified pages, so on-site search can surface a page the banner calls unverified. This
  is intended (a reader already here is not a search engine) but is a seam worth naming.
- The signature-only case this Context motivates — a verified signature with no executed example yet — is not
  publishable today: BK010 (`tooling/src/validate/rules.ts`) requires an executed example on every published
  page. Extending the tier to those pages needs BK010 amended so the executed-example bar applies to the
  indexable (verified) surface, not to a noindexed unverified page — a separate content-model decision, not
  taken here. So every unverified page published so far still carries an executed example (the machine tier,
  ADR-0016); this ADR delivers the policy (noindex, banner, `indexable()`, `wefik verify`), not yet a lower
  publish bar.

### Neutral
- `verified_by: wefik-machine-tier` (set by `wefik publish`) marks machine extraction; a human verifier
  replaces it with their own handle. The two never collide.

## Alternatives considered

| Alternative | Why not |
|---|---|
| Do nothing — publish only machine-tier pages | Caps the corpus at the pages with a runnable example; most extractable facts stay dark. |
| Publish unverified pages and index them | Floods search with unchecked auto-text; the first bad fact a search engine serves is the domain's reputation, not a single page's. |
| A per-page `X-Robots-Tag` header instead of a meta tag | Reintroduces one `_headers` rule per page — the per-page-output scaling the project already removed (ADR-0018). A `<meta>` tag in the page's own `<head>` costs no shared, corpus-sized artifact. |
| Keep everything a draft until a person verifies | Drafts are excluded from the production build, so nothing would ship; the point is to publish the breadth now and verify over time. |

## Reversal

Cheap. `indexable()` is one function; widening it (for example to `confidence !== 'archived'`) re-indexes
every published page and refills the sitemap on the next build. No data migration — `confidence` already
lives in each page's frontmatter.

## Trigger for revisiting

Revisit when the verified count first exceeds ~500 pages, or when the unverified corpus passes ~5,000 pages —
at either threshold the "noindex everything unverified" default is worth re-weighing against a sampled-indexing
or category-by-category approach.
