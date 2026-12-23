# ADR-0001: Astro as the site framework

- **Status:** accepted
- **Date:** 2026-12-23
- **Deciders:** wefik-planning

## Context

The read path must be static HTML that requires **zero JavaScript** on reference pages, which are
the most-visited page type. The site must also render components inside prose (compat matrices,
signatures, verification badges), emit several output formats from one content source, and
validate content structurally at build time.

Candidates: Astro, Next.js, Docusaurus, VitePress, Hugo, Eleventy.

## Decision

> We will build the site with **Astro 5+**, using its content layer for typed collections, MDX for
> authoring, and islands only where interactivity is unavoidable.

## Consequences

### Positive
- Zero JS is the *default*, not an escape hatch — the budget in
  `docs/01-architecture/07-performance-budget.md` becomes achievable rather than aspirational
- Content layer gives build-time schema validation, which is what makes the frontmatter contract
  enforceable instead of advisory
- Components inside MDX without inventing a templating language
- Multiple output formats (`.md`, JSON, chunks) from one collection, in a few lines each

### Negative
- **Build performance at ~100k pages is unproven and is the main technical risk in the stack.**
  Mitigations are specified in `docs/01-architecture/06-infrastructure.md`
- Smaller ecosystem than Next.js for edge cases
- The content layer API is younger than the rest of the stack

### Neutral
- Commits the project to the TypeScript ecosystem, which is where the pipeline tooling lives anyway

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Next.js** | Strong framework, wrong default. We would spend the project suppressing client-side React on pages that need none |
| **Docusaurus / VitePress** | Excellent for project docs; structurally built around a sidebar-and-version model that does not fit an entity-centric corpus across eleven domains. Fighting their IA costs more than building ours |
| **Hugo** | Fastest builds by a wide margin and genuinely tempting at scale. Go templates make components-in-prose painful, and our schema and pipeline tooling is TypeScript |
| **Eleventy** | Close second. Lighter and more flexible, but less structure for typed collections — which is the thing we most need to be rigid |

## Reversal

Expensive but bounded. Content is MDX with portable frontmatter, so the corpus survives a framework
change; layouts and components would be rewritten. Estimated at weeks, not months, provided the
content model has not been contorted to fit Astro-specific behaviour. **Do not let it be.**

## Trigger for revisiting

Either condition, with all four mitigations applied:

- a cold build exceeding **12 minutes for a single domain shard**, or
- **peak build RSS above 6 GB**

Two conditions because at ~100k MDX pages the binding constraint is Node heap, not wall-clock. An
Astro build at that scale does not get slow and then slower — it dies with a heap error, and a
time-only trigger never fires on a memory failure. The 12-minute figure leaves margin under
Cloudflare Pages' hard 20-minute build timeout; a target set *at* 20 minutes has none.

**The fallback is domain-sharded parallel Astro builds**, which the file-count ceiling in
[`../docs/01-architecture/06-infrastructure.md`](../docs/01-architecture/06-infrastructure.md)
already makes mandatory at Phase 2 anyway. Sharding fixes build time, build memory and the file
ceiling with one mechanism.

> **An earlier version of this ADR named Hugo as the fallback for reference pages. That was wrong
> and is recorded here rather than quietly deleted.** This same document rejects Hugo because "Go
> templates make components-in-prose painful" — and reference pages are precisely the page type
> whose justification for MDX is components in prose (`<Signature>`, `<Params>`, `<Compat>`,
> `<Errors>`). Hugo cannot render them. That "fallback" was really: re-author the component layer
> in Go templates, build an MDX→Hugo transformation, and split the renderer across two engines —
> a rewrite labelled as a mitigation, and one that would break D3's acceptance test that a reader
> who can use one reference page can use any other.
>
> A fallback that contradicts the decision it is meant to protect is not a fallback. Sharding is
> the honest answer, and it was available the whole time.
