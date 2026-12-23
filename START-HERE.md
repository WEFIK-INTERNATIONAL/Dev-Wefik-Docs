# START HERE — briefing for the engineering agent

You are reading this because you have been handed the WEFIK Dev Docs repository and asked to
build it. This document is your orientation. Read it completely before taking any action.
It takes about ten minutes and it will save you days.

---

## 1. What you are building, in one screen

A technical knowledge base at `dev.wefik.in` whose ambition is to be the place developers
*and* AI systems go when they need to know how something in software actually works.

It must beat the current references on four axes simultaneously, because beating them on one
is easy and worth nothing:

| Axis | What "winning" means |
|---|---|
| **Breadth** | Languages, runtimes, frameworks, protocols, databases, OS, tooling, cloud, theory — not just browser APIs |
| **Depth** | Every entity documented to reference grade: signature, parameters, returns, errors, version support, caveats, examples |
| **Currency** | A page knows when it was last verified and against which version. Stale pages say so, loudly |
| **Machine-readability** | Every page is simultaneously HTML, Markdown, JSON and an embedding-ready chunk set, with provenance |

If you only internalise one sentence from this repository: **the content model is the product.**
The website is a renderer. The API is a renderer. An AI answer grounded in our corpus is a
renderer. Get the model right and every surface becomes cheap; get it wrong and no amount of
frontend work rescues it.

---

## 2. Read these, in this order

Do not skip. Each one changes how you read the next.

1. [`docs/00-vision/00-manifesto.md`](docs/00-vision/00-manifesto.md) — the argument for why this should exist
2. [`docs/00-vision/01-mission-and-scope.md`](docs/00-vision/01-mission-and-scope.md) — scope and, crucially, **non-goals**
3. [`docs/00-vision/02-competitive-landscape.md`](docs/00-vision/02-competitive-landscape.md) — what MDN/DevDocs/devhints/W3Schools each do well; do not reinvent their mistakes
4. [`docs/02-content/00-content-model.md`](docs/02-content/00-content-model.md) — **the most important document in the repository**
5. [`docs/02-content/03-frontmatter-spec.md`](docs/02-content/03-frontmatter-spec.md) — the exact contract every page obeys
6. [`docs/01-architecture/00-overview.md`](docs/01-architecture/00-overview.md) — system shape
7. [`docs/01-architecture/01-tech-stack-decision.md`](docs/01-architecture/01-tech-stack-decision.md) — what to build with and why those choices are already made
8. [`docs/03-ingestion/01-license-compliance.md`](docs/03-ingestion/01-license-compliance.md) — **read before touching any external source. Non-negotiable.**
9. [`docs/08-roadmap/01-phase-0-foundation.md`](docs/08-roadmap/01-phase-0-foundation.md) — your actual first task list
10. [`docs/06-governance/02-quality-bar.md`](docs/06-governance/02-quality-bar.md) — the standard every page must clear

Then skim the rest of `docs/` so you know what exists and can come back to it.

---

## 3. What to do first

**Phase 0 is built, and its exit gate is not passed.** Read the
[gate review](docs/08-roadmap/07-phase-0-gate-review.md) for what is missing, and
[RFC-0003](rfcs/0003-corrections-from-phase-0.md) for where the plan turned out to be wrong. What
remains needs people: licence reviews, verification of the six seed pages, a deployment and
screen-reader tests. An agent can prepare those and may do none of them. Do not start Phase 1 before
the gate passes.

For reference, Phase 0 is specified in
[`docs/08-roadmap/01-phase-0-foundation.md`](docs/08-roadmap/01-phase-0-foundation.md).
In summary, and in order:

1. **Scaffold the Astro application** per `docs/01-architecture/01-tech-stack-decision.md`.
2. **Implement the content collection schema** from `schemas/page.schema.json` as a Zod
   schema in Astro's content layer, so that an invalid page fails the build. This is the
   single highest-leverage thing you will do. Do it before writing content.
3. **Build the six page-type layouts** from `docs/02-content/02-page-types.md`, using the
   seed pages in `content/` as your fixtures.
4. **Wire the validation CLI** specified in `tooling/README.md` into CI.
5. **Ship a deployable site** with those six seed pages and nothing else. Prove the whole
   pipeline end to end on six pages before you attempt six thousand.

Do **not** begin bulk content generation until steps 1–5 are green. A pipeline that
produces ten thousand pages you then have to re-cut is the single most expensive failure
mode available to you.

---

## 4. Rules you must not break

These are not style preferences. Violating any of them creates damage that is expensive or
impossible to undo.

**R1 — Never copy proprietary content.** W3Schools, Stack Overflow answer text beyond fair
quotation, paywalled books, vendor docs under restrictive terms: **do not ingest, do not
paraphrase closely, do not "rewrite in our own words" from a single proprietary source.**
Write from primary sources — specifications, RFCs, standards drafts, source code, release
notes — and from openly-licensed material whose licence is recorded in `sources/registry.yaml`.
See [`docs/03-ingestion/01-license-compliance.md`](docs/03-ingestion/01-license-compliance.md).

**R2 — Never publish an unverified technical claim as fact.** Every normative statement
(signatures, defaults, version support, security guidance) needs a `sources:` entry in
frontmatter pointing at a primary source. Pages that cannot meet this ship with
`status: draft` and a visible banner. A page with no sources is a liability, not an asset.

**R3 — Never silently change the frontmatter contract.** `schemas/page.schema.json` is a
public interface. Changes go through an ADR in `adr/`, because downstream consumers — our own
API, our offline bundles, third-party AI systems — depend on it.

**R4 — Never remove provenance.** `source_url`, `last_verified`, `verified_against` and
`contributors` travel with a page forever, including through automated rewrites. If your
tooling drops them, your tooling is broken.

**R5 — Never ship a page without stating its currency.** Every page renders its
`last_verified` date and the version it was verified against. "We don't know how old this is"
is the failure mode that killed the trustworthiness of most of the web's technical content.

**R6 — Do not optimise for page count.** Coverage is measured in
[`docs/02-content/08-coverage-map.md`](docs/02-content/08-coverage-map.md) by *entities
documented to reference grade*, not by files committed. Ten thousand thin stubs is a worse
outcome than five hundred excellent pages, and it is much harder to recover from.

**R7 — Accessibility and performance budgets are acceptance criteria, not aspirations.**
See [`docs/01-architecture/07-performance-budget.md`](docs/01-architecture/07-performance-budget.md)
and [`docs/04-design/04-accessibility.md`](docs/04-design/04-accessibility.md). A build that
breaches a budget fails CI.

---

## 5. How to work in this repository

- **Branch** per the project's configured development branch convention. Never commit to
  `main` directly.
- **Decisions** that constrain future work go in `adr/` using
  [`adr/0000-template.md`](adr/0000-template.md). If you make an architectural choice and
  do not record it, the next agent will re-litigate it and possibly reverse it.
- **Proposals** that are not yet decided go in `rfcs/` using
  [`rfcs/0000-template.md`](rfcs/0000-template.md).
- **Content** goes in `content/<page-type>/...` and must validate against the schema.
- **Anything you learn that contradicts this plan** — write it down. This plan was authored
  before implementation and is therefore wrong in places. Finding where is useful work.
  Open an RFC; do not quietly diverge.

---

## 6. Things this plan deliberately leaves to you

The plan fixes the *contract* and leaves the *craft* open. You decide:

- The exact component implementations behind the design tokens
- The chunking heuristics inside the stated chunking contract
- Which entities to document first inside a given coverage tranche
- Build-performance engineering (incremental builds, caching strategy)
- Test strategy specifics beyond the required gates

Where this document and a `docs/` document disagree, the `docs/` document wins — it is more
specific. Where two `docs/` documents disagree, that is a bug: open an issue.

---

## 7. The honest assessment

This project as scoped is larger than MDN, which has had a full-time staffed team and
corporate backing for twenty years. You will not match its depth on web platform APIs in a
year, and pretending otherwise in planning documents is how projects die on contact with
reality.

What *is* achievable, and what this plan is actually built around:

- **Beat everyone on breadth-with-structure** — one coherent model across many ecosystems is
  something nobody currently offers
- **Beat everyone on machine-readability** — this is a genuinely open field right now
- **Beat everyone on currency signalling** — cheap to do, enormously valuable, and almost
  universally neglected
- **Match devhints and DevDocs quickly** — their surface area is tractable
- **Approach MDN selectively** — pick domains where MDN is thin or absent and own those first

Read [`docs/00-vision/04-success-metrics.md`](docs/00-vision/04-success-metrics.md) for how
this is measured rather than asserted. Build the thing that can win, not the thing that
sounds biggest.

Now go read the manifesto.
