# ADR-0012: A content page may run one script of 2 KB, for offline support and search

- **Status:** proposed
- **Date:** 2026-12-23
- **Expires:** 2027-06-30. Without a renewal by then, the budget goes back to 0 KB
- **Deciders:** maintainers. The owner asked for this record and gave the wording of the new gate; an AI
  agent drafted and built it, and may propose but not decide

## Context

The Phase 0 gate has two conditions that pull against each other. Reference pages ship 0 KB of JavaScript,
and the offline app serves the seed pages. A service worker only starts when a script registers it.

Both conditions could be met to the letter, and for a while they were. The home, index and search pages
registered the worker, and content pages had no script. The cost fell on the readers who matter most:
ADR-0004 estimates that about 60% arrive from a search engine and read one page. They never got an offline
copy, and `/` did nothing for them.

## Decision

> We will let a content page run **one inline script of at most 2 KB** that does two things and nothing
> else, with no framework in it:
>
> 1. It registers the service worker, after the page has loaded, unless the browser asks sites to save data
> 2. It opens the search dialog, on `/`, `k` or an empty search box, and follows `g` `d`, the one other
>    shortcut the [search specification](../docs/01-architecture/04-search-architecture.md#keyboard-first-ux)
>    asks for
>
> No script file loads until the reader opens search. `wefik budget` checks this list, not only the size.

This amends one clause of [ADR-0004](0004-static-first-rendering.md), the "0 KB" for reference, concept
and guide pages. The rest of it stands. When this record is accepted, note the amendment in its status.

## Measured

| | Before | Now |
|---|---|---|
| Script a reference page runs | 0 | 602 bytes |
| Reference page, compressed | 11.6 KB | 12.8 KB, because the search box is part of the page |
| Script files it loads | 0 | 0, and 21 KB when the reader opens search |
| All the script an index page can load | 27.8 KB | 21.5 KB, because Astro's island code is gone |
| Offline copy of the site shell | Not from here | 197 KB, once, after the page has loaded |

## Consequences

### Positive
- The page a reader arrives on works offline from then on, and so does search
- One mechanism opens search on every page
- The gate names what may run. A size limit alone would let 2 KB of anything in

### Negative
- ADR-0004 warns that script on a reference page does not come off again. The expiry date and the list are
  there to make that harder to happen by accident
- A reader who never comes back still downloads 197 KB in the background. The search index adds about 5 KB
  to that with every page, which would be more than 10 MB at the 2,000 pages of Phase 1. `wefik budget`
  therefore stops the build at 500 KB, near 60 pages. [RFC-0003](../rfcs/0003-corrections-from-phase-0.md), item 21, proposes
  what to do by then
- Single-key shortcuts on every page need a way to turn them off (WCAG 2.1.4). The accessibility page
  has one

### Neutral
- Pages still work without JavaScript. The search box submits to the search page, which needs it

## Alternatives considered

| Alternative | Why not |
|---|---|
| Keep 0 KB, and register the worker from the other pages | Meets both conditions on paper and leaves out most readers. It is what we go back to if this is rejected |
| Drop the offline app | It is a gate condition, and the part of the plan that keeps the corpus out of anyone's control |
| Put copy buttons in the list as well | The component inventory allows them on any page, up to 1 KB, and readers will miss them. They are 288 bytes, and all three jobs together would fit in 1 KB. The wording of the gate says "only", so they are left out until a maintainer adds them |
| Use Astro's islands for the dialog | Their loader is 2.1 KB before any of our code |

## Reversal

Cheap. Revert the commit that adds this record.

## Trigger for revisiting

The expiry date, a third job for the script, or an offline copy that reaches 500 KB.
