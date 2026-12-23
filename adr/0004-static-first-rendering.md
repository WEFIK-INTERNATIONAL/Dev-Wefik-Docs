# ADR-0004: Static-first rendering, zero JS on reference pages

- **Status:** accepted
- **Date:** 2026-12-23
- **Deciders:** wefik-planning

## Context

The primary use case is: a developer has a question, needs an answer, and returns to their editor.
DevDocs set the expectation that documentation lookup is instant. The content must also be
crawlable, offline-capable, printable, and readable without JavaScript.

## Decision

> All content is **pre-rendered static HTML**, served from the edge. **Reference, concept and guide
> pages ship 0 KB of JavaScript.** Interactivity exists only as islands on search, the target lens,
> the version switcher and copy buttons.

## Consequences

### Positive
- Fastest possible lookup; nothing to hydrate before the answer is readable
- Crawlable, offline-capable and printable by construction
- No origin server on the read path — a traffic spike is free and there is nothing to patch
- Forces content value into text and structure, which is what survives chunking

### Negative
- Some interactions are harder or impossible. **This is accepted**, and features that require them
  are rejected rather than accommodated
- Copy buttons must be inline vanilla JS, because a framework runtime to support a two-line
  clipboard call would consume the entire budget of the most-visited page type
- Every page is a build artefact, so build time governs correction latency

### Neutral
- Rules out personalisation on the read path, which is a non-goal anyway

## Alternatives considered

| Alternative | Why not |
|---|---|
| **SPA with client routing** | Adds JS to every page to optimise a navigation pattern most readers do not have — ~60% arrive from search and read one page |
| **SSR** | An origin on the critical path, with cost and failure modes, for content that does not change per request |
| **ISR / on-demand rendering** | Solves a build-time problem by adding runtime complexity. Prefer fixing the build |

## Reversal

Low cost to add islands; high cost to reverse the principle. Once JS is on the reference page it
does not come off — every subsequent feature assumes it is there.

## Trigger for revisiting

A content requirement that genuinely cannot be served statically. Interactive code execution is the
only known candidate, and it is a stated non-goal.
