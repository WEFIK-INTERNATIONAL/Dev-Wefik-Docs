# Content pipeline

How a fact becomes a published, verified, machine-readable page. Every page — human-written,
AI-assisted or ingested — travels this path. **There is no fast lane.**

## The eight stages

```
 1 SOURCE      2 DRAFT        3 STRUCTURE     4 VERIFY
 primary   →   prose +    →   frontmatter  →  claims checked
 source        examples       + blocks        against source
 recorded                                          │
                                                   ▼
 8 MAINTAIN  ← 7 PROJECT   ← 6 PUBLISH    ← 5 REVIEW
 re-verify      5 renderers   merge to        human sign-off
 on schedule    generated     main            + CI gates
```

### Stage 1 — Source

Nothing is written before its primary source is identified and recorded in
[`../../sources/registry.yaml`](../../sources/registry.yaml) with licence and attribution
obligations.

**Exit criteria:** a registry entry exists; the licence permits the intended use; the source is
pinned (spec version, RFC number, commit SHA, release tag).

**Gate:** `wefik sources check` fails the build on any `sources[]` reference not in the registry.

### Stage 2 — Draft

Prose and examples written against the source. The style guide applies from the first sentence —
retrofitting voice is more expensive than writing it correctly.

**Exit criteria:** every normative claim traceable to a stage-1 source; every example runnable
or explicitly marked `unverified`.

**AI-assisted drafting is permitted and expected.** It changes nothing about stages 4–6.
See [`../05-ai/03-ai-authoring-loop.md`](../05-ai/03-ai-authoring-loop.md).

### Stage 3 — Structure

Frontmatter completed against [`../02-content/03-frontmatter-spec.md`](../02-content/03-frontmatter-spec.md):
identity, taxonomy, lifecycle, compat targets, sources, relationships. Structured blocks
(`<Signature>`, `<Params>`, `<Compat>`, `<Returns>`, `<Errors>`) populated.

**Exit criteria:** `wefik validate <file>` passes.

**Gate:** Zod schema validation in Astro's content layer. An invalid page fails the build —
this is the mechanism that makes the contract real.

### Stage 4 — Verify

The stage that distinguishes this project. A verifier who is **not the author** confirms each
normative claim against the primary source and records:

- `last_verified` — today's date
- `verified_against` — exact version(s) checked
- `confidence` — per normative block
- `verified_by` — contributor identity

Runnable examples are executed by `wefik verify:examples`. Unrunnable examples carry
`unverified: true` and render with a marker.

**Exit criteria:** no normative block left at `unverified` on a page intended for
`status: published`.

**Gate:** CI rejects `status: published` with any unsourced normative block, or with
`last_verified` absent.

### Stage 5 — Review

Human review by pull request, against the rubric in
[`../06-governance/01-editorial-review.md`](../06-governance/01-editorial-review.md): technical
accuracy, scope correctness, style conformance, example quality, accessibility of structure.

**Exit criteria:** approval from a reviewer with domain rights, recorded in `contributors[]`.

**Gate:** branch protection. Self-merge of content is not permitted.

### Stage 6 — Publish

Merge to `main`. CI builds, runs all gates, deploys. Verification metadata renders on the page.

**Gates, all blocking:** schema · internal links · external link liveness (weekly, non-blocking
on PRs to avoid flakiness) · licence compliance · example execution · accessibility (axe) ·
performance budget · taxonomy integrity.

### Stage 7 — Project

Build generates every projection from the same source:

| Projection | Output |
|---|---|
| HTML | `/{domain}/{path}/` |
| Raw Markdown | `/{domain}/{path}.md` |
| JSON | `/api/v1/pages/{id}` |
| Chunks | chunk corpus + manifest, with stable IDs |
| Compat | `/api/v1/compat/{entity}` and the D1 table |
| Search | Pagefind index + hosted index push |
| Offline | per-domain bundles to R2 |
| Discovery | `llms.txt`, `sitemap.xml`, feeds |

No projection is hand-maintained. If one drifts from the source, that is a build bug.

### Stage 8 — Maintain

Pages have a **staleness threshold** by domain. Exceeding it opens an automated re-verification
issue and renders a staleness banner.

| Domain class | Threshold | Reason |
|---|---|---|
| Fast-moving frameworks, cloud, AI tooling | 90 days | Breaking changes land quarterly |
| Languages, runtimes, databases | 180 days | Annual-ish release cadence |
| Protocols, formats, CS fundamentals | 365 days | Change is rare and announced |
| `lifecycle: historical` | None | By definition fixed; re-verified only on correction |

Re-verification is a first-class work item with its own budget, not an afterthought. A project
that does not plan for it produces a corpus that rots faster than it grows — which is precisely
the failure we exist to fix.

## Ingested content

External openly-licensed content enters at **stage 2**, never later. It is normalised into our
model, then travels stages 3–8 identically. It is never published as-is.

Attribution travels in frontmatter (`sources[].attribution`) and renders on the page. See
[`../03-ingestion/`](../03-ingestion/).

## Bulk generation guard

Bulk authoring — AI-assisted or scripted — is permitted only when:

1. The target page type has ≥ 20 reference-grade examples already published
2. A domain owner has approved the entity list
3. Output lands in a batch branch, never directly on `main`
4. Verification capacity exists for the batch **before** generation starts
5. The batch is reviewed in slices, with the first slice fully reviewed before the rest generates

**Rationale:** the expensive failure in this project is not a wrong page, it is ten thousand
wrong pages that must be re-cut by hand. Constraint 5 exists specifically so that discovering a
systematic error costs one slice, not one batch.

## Pipeline SLOs

| Stage | Target |
|---|---|
| Validation feedback (local) | < 5s for one file |
| Full CI gate run | < 10 min |
| Publish → live | < 15 min |
| Publish → projections updated | < 24h |
| Correction → live | < 72h (Tier 1 metric) |

---

*Next: [Data model](03-data-model.md).*
