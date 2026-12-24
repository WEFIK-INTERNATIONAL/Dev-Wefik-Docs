# Phase 0 — Foundation

**Goal:** prove the entire pipeline end to end on **six pages**, one per page type.

**Not a goal:** content volume. Six pages is the target, not a starting point. If the content
model is wrong, this is where it costs six pages to find out instead of fifty thousand.

This is the phase the engineering agent starts with. See [`../../START-HERE.md`](../../START-HERE.md).

## Deliverables

### 1. Application scaffold
- Astro 5 project, TypeScript strict, pnpm
- Directory layout per [`../01-architecture/01-tech-stack-decision.md`](../01-architecture/01-tech-stack-decision.md)
- `src/styles/tokens.css` implementing [`../04-design/01-design-tokens.md`](../04-design/01-design-tokens.md) in full, both themes
- Base layout: header, topic nav, content, on-page TOC, footer, skip link

### 2. The content contract — highest-leverage item

- Zod schema in Astro's content layer mirroring [`../../schemas/page.schema.json`](../../schemas/page.schema.json)
- **An invalid page fails the build.** Verify this by deliberately breaking a page
- Generated TypeScript types from the JSON Schema, so contract and code cannot drift
- Validation error messages carry the `FM###` codes from the frontmatter spec

> **Do this before writing any content.** Every hour spent here saves a day later. A pipeline
> that produces pages the schema later rejects is the most expensive mistake available in this
> phase.

### 3. Six page-type layouts
`ReferenceLayout`, `ConceptLayout`, `GuideLayout`, `TutorialLayout`, `RecipeLayout`,
`CheatsheetLayout` — built against the seed pages in [`../../content/`](../../content/) as fixtures.

### 4. Core content components
`<Signature>`, `<Params>`, `<Returns>`, `<Errors>`, `<Compat>`, `<Example>`, `<Caveat>`,
`<Security>`, `<Steps>`, `<EntityLink>`, `<VersionNote>`.

Plus the trust components, which are the rendered form of the project's whole argument:
`VerificationBadge`, `StalenessBanner`, `ConfidenceBadge`, `SourcesList`, `LifecycleBanner`,
`Contributors`, `CorrectionLink`.

### 5. Validation CLI
`wefik`, per [`../../tooling/README.md`](../../tooling/README.md):

```
wefik validate [path]        schema + frontmatter rules
wefik taxonomy check         topics, tags, targets, related[] resolution
wefik sources check          registry resolution + pinned_ref presence
wefik licence check          Mode D guard, attribution, dependency licences
wefik verify:examples        execute/parse every sample
wefik budget                 performance budget enforcement
wefik links --internal       internal link integrity
wefik grade [--explain]      quality grade per page
wefik new <type> <path>      scaffold a valid page
```

`wefik grade --explain` and `wefik new` are contributor-experience features and belong in Phase 0,
not later — they are what make the quality bar actionable rather than discouraging.

### 6. CI pipeline
Every gate from [`../07-operations/00-build-and-deploy.md`](../07-operations/00-build-and-deploy.md),
wired and blocking. Preview deploys on PRs.

### 7. Tier 1 search
Pagefind over the built output. Keyboard-driven dialog. Symbol tokenisation from
`taxonomy/symbols.yaml`. Works offline.

### 8. Deployment
Cloudflare Pages. Preview, staging, production. Rollback rehearsed.

### 9. The six seed pages
One per type, each **reference grade**, each with real sources and real verification. These are
permanent CI fixtures, not throwaway samples.

## Exit gate

All must pass:

- [ ] Six seed pages published, all reference grade, all verified by a human who is not the author
- [ ] An invalid page **fails the build** — demonstrated, not assumed
- [ ] All CI gates blocking and green
- [ ] Tier 1 search returns the right page as rank 1 for each seed entity's exact name
- [ ] Symbol search works (`=>`, `::`, `?.` resolve to their entities)
- [ ] Reference pages run **≤ 2 KB of JavaScript: service-worker registration and the search-dialog
  opener only, no framework runtime** — `wefik budget` asserts the list, not only the size
  ([ADR-0012](../../adr/0012-content-page-script.md))
- [ ] Performance budgets met on every seed page
- [ ] Lighthouse accessibility 100 on every seed page
- [ ] axe: zero serious or critical violations
- [ ] Keyboard-only walkthrough passes
- [ ] Screen-reader walkthrough passes (NVDA + Firefox, VoiceOver + Safari)
- [ ] 400% zoom reflow passes
- [ ] Both themes pass contrast checks from the token values
- [ ] Offline: the PWA serves the seed pages and search works with the network disabled
- [ ] `/{path}.md` returns raw Markdown with correct canonical and verification headers
- [ ] Rollback rehearsed and timed under 5 minutes
- [ ] S1 unpublish runbook written and rehearsed

## Explicitly out of scope for Phase 0

API beyond `.md` · chunk corpus · bulk export · MCP · hosted search · target lens · coverage page
· bundles · ingestion pipeline · any bulk content.

## The trap

The trap in Phase 0 is treating it as setup to rush through before the "real work" of writing
content. It is the opposite: **Phase 0 is where the project's correctness is decided.**

Specifically, resist:
- Writing more than six pages "since the layouts are nearly done"
- Deferring schema enforcement because it slows authoring
- Skipping the manual accessibility tests because axe is green
- Shipping a layout without its seed fixture
- Starting any ingestion

Every one of those feels like progress and each one removes a guarantee the rest of the plan
depends on.

---

*Next: [Phase 1 — First domains](02-phase-1-first-domains.md).*
