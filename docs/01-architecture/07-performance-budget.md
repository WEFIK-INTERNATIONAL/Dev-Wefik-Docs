# Performance budget

Budgets are **acceptance criteria**, not aspirations. A build that breaches a hard budget fails
CI. This is the only mechanism that reliably prevents a fast site from slowly becoming a slow one.

## Why this is strict

The primary use case is: a developer has a question, needs an answer, and returns to their
editor. Every 100ms is a direct tax on that. DevDocs set the expectation that documentation
lookup is instant; a reader who finds us slower will use something else and never come back.

## Hard budgets — CI fails on breach

Measured on the built artefact, on a simulated mid-tier mobile device over throttled 4G.

| Metric | Budget | Notes |
|---|---|---|
| **HTML per page** | ≤ 60 KB gzipped | Includes inlined critical CSS |
| **CSS total** | ≤ 20 KB gzipped | All of it, every page |
| **JS a reference page runs** | ≤ 2 KB gzipped, inline | Offline support and the search opener, nothing else ([ADR-0012](../../adr/0012-content-page-script.md), until 2027-06-30) |
| **All JS a page can load** | ≤ 35 KB gzipped | Including what loads on request: search, compat filter, version switcher |
| **Fonts** | ≤ 60 KB total, self-hosted, subset | No external font requests, ever |
| **Images per page** | ≤ 100 KB | Diagrams are SVG; SVG counts here |
| **Total page weight (p95)** | ≤ 200 KB gzipped | Everything |
| **Requests (p95)** | ≤ 12 | Including fonts |
| **LCP** | ≤ 1.5s | Throttled 4G, mid-tier mobile |
| **CLS** | ≤ 0.05 | |
| **INP** | ≤ 150ms | |
| **TTFB** | ≤ 200ms | Edge-cached static |
| **Lighthouse Performance** | ≥ 95 | Median across a sampled page set |
| **Lighthouse Accessibility** | 100 | Hard requirement, no exceptions |

**The limit on reference pages is the load-bearing line in this table.** Astro's default is zero, and
staying within 2 KB of a named list keeps the most-visited page type structurally fast. Every
proposal to add interactivity to reference pages is measured against it. `wefik budget` checks which
scripts run as well as how large they are.

## Soft budgets — warn, review at phase gate

| Metric | Target |
|---|---|
| Search first-result latency (Tier 1) | ≤ 50ms |
| Search first-result latency (Tier 2) | ≤ 150ms p95 |
| Pagefind index fragment per query | ≤ 100 KB |
| Time to interactive, search page | ≤ 2s |
| Build output total size | Tracked, reported per deploy |

## Budget by page type

Different types have genuinely different needs:

| Type | HTML | JS | Rationale |
|---|---|---|---|
| Reference | ≤ 60 KB | ≤ 2 KB | Dense tables, no interaction needed |
| Concept | ≤ 60 KB | ≤ 2 KB | Prose and diagrams |
| Guide | ≤ 50 KB | ≤ 2 KB | Steps and code |
| Tutorial | ≤ 70 KB | ≤ 15 KB | Progress indicator only |
| Recipe | ≤ 40 KB | ≤ 2 KB | Short by nature |
| Cheatsheet | ≤ 80 KB | ≤ 10 KB | Dense by design; optional filter |

## Enforcement

1. **Build-time size check** — `wefik budget` reads the output and fails on hard breaches
2. **Lighthouse CI** — sampled pages per deploy, one per page type per domain
3. **Field data** — cookieless RUM for LCP/CLS/INP, reviewed monthly
4. **Budget regression report** — posted on every PR, showing delta from `main`

A PR that increases total CSS by 2 KB should have to justify it in review. That only happens if
the number is in front of the reviewer, which is the point of the delta report.

## Techniques committed to

- Static HTML, edge-cached, no SSR on the read path
- Critical CSS inlined; the remainder loaded with low priority
- Self-hosted, subset, variable fonts with `font-display: swap`; system-font fallback stack
  metrically matched to limit shift
- SVG for all diagrams, rendered at build time (no runtime Mermaid)
- No third-party scripts. No analytics script beyond a cookieless, self-hosted beacon
- `content-visibility: auto` on long reference tables
- Prefetch on hover/viewport for likely next navigations, bounded
- Compression: Brotli, with precompressed assets

## Techniques explicitly rejected

| Rejected | Why |
|---|---|
| Client-side routing / SPA shell | Adds JS to every page to optimise a navigation pattern most readers do not have |
| Runtime syntax highlighting | Highlight at build time; shipping a highlighter is tens of kilobytes for zero reader benefit |
| Web fonts for code | System monospace stack is excellent and free |
| Runtime Mermaid | Build-time SVG |
| Third-party analytics | Privacy posture and payload |
| Lazy-loading body content | Breaks in-page search (`Ctrl-F`), which is a core lookup behaviour |

That last one matters more than it looks. A reader hitting `Ctrl-F` on a reference page and not
finding a parameter that is on the page is a bug, no matter how good the LCP number is.

## Budget exceptions

Granted by ADR only, with: the metric, the proposed new number, the reader-facing benefit, and
an expiry date at which it is re-reviewed. **Exceptions without expiry dates become permanent
regressions** — that is how every slow site got slow.

---

*Next: [Offline and PWA](08-offline-and-pwa.md).*
