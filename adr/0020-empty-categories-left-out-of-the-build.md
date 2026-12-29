# ADR-0020: An empty category page is built but noindex, and kept out of navigation

- **Status:** proposed.
- **Date:** 2026-12-29
- **Deciders:** an AI agent implemented the choice the owner set out (leave out, or placeholder) and recorded
  the reasoning here for the owner to ratify; the owner directed that the choice be made and built.

## Context

`pnpm build` excludes drafts, and `src/pages/[...path].astro` emits a landing page for every domain and
topic in the taxonomy regardless of whether any published page lives under it. With the corpus still
entirely drafts, the production build therefore shipped dozens of hollow category shells — `/infrastructure/`,
`/cs/`, `/systems/`, `/runtimes/` and the rest — pages whose only content is "nothing here yet". A thin,
contentless page is not neutral: a search engine indexes it and learns the section is empty, which damages
the ranking the project wants. The owner asked for one of two fixes — leave the page out of the build, or
render an honest placeholder — and for the choice to be made. One hard constraint decides it: the coverage
map at `/coverage/` **deliberately links every declared domain and topic** to show where the gaps are, so a
category page must *exist* or those links break. Simply dropping empty categories from the build produced 22
`LN001` "leads to nothing" errors from the coverage page and the home page.

## Decision

Every category landing page is still **built**, so the coverage map's links resolve, but an empty one — no
published page under it — is marked **`noindex`** (via BaseLayout) so a search engine never indexes a hollow
page, and is **dropped from the home page, its parent's child list, and the nav tree** so it never clutters
navigation. One predicate, `isBuiltCategory(key)` in `src/lib/data.ts` (`pagesUnder(key).length > 0`),
drives all of it, and all of it reverses the moment a page under the category is published: it indexes, and
it rejoins the home page and the nav. In a preview build drafts count, so nothing is hidden there. An empty
category is thus an honest placeholder — reachable from the coverage map and by direct URL, carrying the
site nav that links to what *does* exist and a "request this page" link — that is invisible to search and to
casual browsing until it has content. We chose this over hard exclusion because a declared category that the
coverage map points at must not 404, and `noindex` reaches the SEO goal (a hollow page is never indexed)
without breaking a single link.

## Consequences

### Positive
No hollow page is indexed; every internal link resolves, the coverage map included; and the treatment is
self-healing — the first published page under a category makes its landing page indexable and brings it back
into the home page and the nav automatically.

### Negative
An empty category page still exists and is served, so it costs a little crawl budget even though it is
`noindex`, and a reader who follows a coverage-map link reaches a near-empty placeholder rather than content.

### Neutral
Preview builds are unchanged: drafts count toward `isBuiltCategory`, so every section renders and is
`noindex` exactly as every preview page already is.

## Alternatives considered

| Alternative | Why not |
|---|---|
| Leave empty categories out of the production build entirely (404) | The coverage map links every declared category by design, so excluding them breaks those links (22 `LN001` errors). A 404 for a category the site itself points at is worse than a `noindex` placeholder. |
| Do nothing — keep indexable shells | Rejected: the hollow indexable pages are the bug this ADR fixes. |

## Reversal

Cheap: drop the `noindex` argument in `IndexLayout` and the `isBuiltCategory` filters on the home page, the
child list, and the nav tree, and delete the predicate in `data.ts`. No data migrates.

## Trigger for revisiting

Revisit if crawl budget spent on `noindex` placeholders becomes measurable, or if the coverage map is
rebuilt to not link empty categories — at which point hard exclusion (an honest 404) becomes viable and
cheaper than serving placeholders.
