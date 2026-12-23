# ADR-0011: The service worker fetches pages from the network first, and carries the theme

- **Status:** proposed
- **Date:** 2026-12-23
- **Deciders:** maintainers (drafted by an AI agent, which may propose but not decide)

## Context

[`08-offline-and-pwa.md`](../docs/01-architecture/08-offline-and-pwa.md) asks for a cache-first service
worker for visited pages. That shows a returning reader the saved page even when a corrected one is
online. S1 content has to be gone within an hour, and the architecture ranks correctness and currency
above speed.

Separately, reference, concept and guide pages ship no JavaScript (ADR-0004), yet need a theme switch,
and offline copies have to show their age.

## Decision

> We will fetch pages from the network first and use the saved copy when the network fails or takes
> longer than 4 seconds. A 404 or 410 deletes the saved copy. Files with a hash in their name stay
> cache-first. The service worker also writes the chosen theme and the "you are offline" notice into
> the HTML on its way to the browser, so content pages need no script for either.

## Consequences

### Positive
- A correction or a withdrawal reaches every online reader on their next visit
- Content pages keep 0 KB of JavaScript and still honour a chosen theme
- An offline page always says when it was saved

### Negative
- A repeat visit online waits for the network, one round trip to the edge, instead of opening from disk
- With a theme chosen or while offline, the worker holds a page until all of it has arrived. Pages are
  about 10 KB, so this is not visible today
- The theme needs the service worker. In a browser that blocks it, pages follow the system setting

### Neutral
- The worker is registered by the home, index and search pages. Someone who only ever opens content
  pages from a search engine gets no offline copy until they visit one of those

## Alternatives considered

| Alternative | Why not |
|---|---|
| Cache-first, as planned | Keeps serving a withdrawn page to the readers who already trusted it |
| Cache-first with a background update | Still shows the old page once, and once is what S1 forbids |
| A theme script on every page | Breaks the 0 KB budget, which is an exit condition |
| Follow the system setting only | Drops the Phase 0 theme switch |

## Reversal

Cheap. One function in `src/pwa/sw.js`, and readers pick up the change on their next visit.

## Trigger for revisiting

Field data showing p75 TTFB above 200 ms for repeat visits.
