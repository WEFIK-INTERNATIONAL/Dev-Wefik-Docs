<div align="center">

<h1><img src="assets/brand/wordmark-lockup.svg" alt="WEFIK Dev Docs, dev.wefik.in" width="420"></h1>

**The knowledge layer for software.**
A single, versioned, machine-readable reference for everything developers need to know —
from the ancient to the bleeding edge.

[Vision](docs/00-vision/00-manifesto.md) ·
[Architecture](docs/01-architecture/00-overview.md) ·
[Content Model](docs/02-content/00-content-model.md) ·
[Roadmap](docs/08-roadmap/00-roadmap.md) ·
[Start Here (agents)](START-HERE.md)

</div>

---

## What this repository is

This repository is **the plan and the source of truth** for WEFIK Dev Docs — a technical
knowledge base intended to be more complete, more current, more trustworthy and far more
*usable by machines* than the references developers reach for today.

It contains the full engineering, content, licensing, design, governance and operational plan,
written so that a competent engineer — human or AI — can read it end to end and start building
without asking a single question. The plan came first, on purpose. A knowledge base that is wrong
about its own foundations cannot be fixed later by shipping faster.

It also contains what [Phase 0](docs/08-roadmap/01-phase-0-foundation.md) builds: the site, the
`wefik` command that enforces the rules, and six seed pages that exercise all of it.

## The one-paragraph pitch

Developer knowledge today is fragmented across a browser-standards reference (MDN), a
multi-source aggregator (DevDocs), a cheatsheet collection (devhints), a beginner tutorial
site (W3Schools), ten thousand blog posts of unknown vintage, and a Q&A archive that is
slowly fossilising. Each is excellent at one job and absent from the others. None of them
were designed for the era in which **the majority of reads are performed by machines** on
behalf of a human. WEFIK Dev Docs is one corpus, one content model, one taxonomy, one
version axis, one trust model — covering language reference, platform reference, concepts,
guides, tutorials, recipes and cheatsheets — published simultaneously as a website, an
offline archive, a data API, and a retrieval surface built for AI systems.

## Repository map

| Path | What lives there |
|---|---|
| [`docs/00-vision/`](docs/00-vision/) | Why this exists, what it is not, how we know if it worked |
| [`docs/01-architecture/`](docs/01-architecture/) | Stack, pipeline, data model, search, API, infra, performance |
| [`docs/02-content/`](docs/02-content/) | Content model, taxonomy, page types, frontmatter, style guide |
| [`docs/03-ingestion/`](docs/03-ingestion/) | How external knowledge enters — legally and verifiably |
| [`docs/04-design/`](docs/04-design/) | Design principles, tokens, components, IA, accessibility |
| [`docs/05-ai/`](docs/05-ai/) | Machine-readable contract, RAG, AI-assisted authoring, provenance |
| [`docs/06-governance/`](docs/06-governance/) | Who decides what, review process, quality bar, RFC process |
| [`docs/07-operations/`](docs/07-operations/) | Build, deploy, observability, cost, distribution, community |
| [`docs/08-roadmap/`](docs/08-roadmap/) | Phased plan, milestones, risk register |
| [`schemas/`](schemas/) | JSON Schemas that machine-validate every page |
| [`taxonomy/`](taxonomy/) | The canonical topic tree, tags, difficulty and status vocabularies |
| [`sources/`](sources/) | Registry of every external source, with its licence and obligations |
| [`templates/`](templates/) | Authoring templates, one per page type |
| [`content/`](content/) | Seed pages — one worked example of every page type |
| [`adr/`](adr/) | Architecture Decision Records — decisions that are now binding |
| [`rfcs/`](rfcs/) | Proposals under discussion |
| [`src/`](src/) | The site: Astro layouts, components, styles, search and offline support |
| [`assets/brand/`](assets/brand/README.md) | The wordmark, glyph and icons, with the rules for using them |
| [`tooling/`](tooling/) | The `wefik` command: validation, example runner, budgets, grading, scaffolding |
| [`tests/`](tests/) | Unit tests, builds of deliberately broken pages, and browser tests |

## Reading order

**If you are new and human**, read in this order and stop whenever you have what you need:

1. [Manifesto](docs/00-vision/00-manifesto.md) — the argument
2. [Mission and scope](docs/00-vision/01-mission-and-scope.md) — the boundaries
3. [Competitive landscape](docs/00-vision/02-competitive-landscape.md) — the honest assessment
4. [Architecture overview](docs/01-architecture/00-overview.md) — how it is built
5. [Content model](docs/02-content/00-content-model.md) — the heart of the system
6. [Roadmap](docs/08-roadmap/00-roadmap.md) — what happens when

**If you are an AI agent assigned to build this**, read [`START-HERE.md`](START-HERE.md) first.
It is written for you and it tells you what to do, in what order, and what not to touch.

## Status

| | |
|---|---|
| **Phase** | 0 — built, exit gate **not passed**. See the [gate review](docs/08-roadmap/07-phase-0-gate-review.md) |
| **Content pages published** | **0.** Six seed fixtures exist, all `status: draft`, all `confidence: unverified` |
| **Sources licence-verified** | **0 of 14** — the registry is a seed template; citation is blocked until a human reviews it |
| **Site** | Builds and runs locally. Not deployed |
| **Open decisions** | [RFC-0001](rfcs/0001-stable-identifiers.md) and [RFC-0002](rfcs/0002-block-level-schema.md) come before any content tooling. [RFC-0003](rfcs/0003-corrections-from-phase-0.md) has 21 corrections to the plan. ADR-0009 to ADR-0012 are [proposed](adr/README.md) |
| **Licence (code)** | Apache-2.0 — see [`LICENSE`](LICENSE) |
| **Licence (content)** | CC BY-SA 4.0; code samples CC0 — see [`LICENSE-CONTENT`](LICENSE-CONTENT) |

Those zeros are deliberate and are the point. Nothing here claims to be verified, because nothing
here has been. Checking a page against its source takes a person who can be asked why they signed off.

## Run it

You need [pnpm](https://pnpm.io/installation) 12. It fetches the right Node.js version by itself.

```bash
pnpm install
```

```bash
pnpm dev
```

`pnpm dev` shows drafts, so you see the six seed pages. Production builds leave drafts out, so
`pnpm build` produces a site without content pages until a person has verified one.

| | |
|---|---|
| `pnpm validate` | Checks every page, vocabulary, source and dependency licence |
| `pnpm wefik grade --explain` | Says what each page still needs, as a list of tasks |
| `pnpm wefik new recipe languages/python/stdlib/itertools/flatten-a-list` | Starts a page that already passes |
| `pnpm verify:examples` | Runs or parses every code sample |

All commands are in [`tooling/README.md`](tooling/README.md).

A validator is only trustworthy once it has been shown to **fail**. Running one against good content
proves nothing: a validator that returns success unconditionally passes that test. So every rule has
a page that breaks it, in [`tests/unit/rules.test.ts`](tests/unit/rules.test.ts) and in the six
fixtures under [`tooling/prototype/fixtures/invalid/`](tooling/prototype/fixtures/invalid/), and CI
checks that each is rejected for its own rule.

What the Mode D guard does **not** do: it blocks *citation* of a proprietary source, in `sources[]`
and in `compat.targets[].source`. The real W3Schools risk is uncited close paraphrase, which by
construction leaves no registry entry to catch. That remains a human review responsibility, not a gate.

## A warning worth reading before you contribute

The hardest problem in this project is **not** technical. It is that a knowledge base is only
valuable if it is *trusted*, and trust is destroyed far faster than it is built. One
confidently-worded wrong answer about a security API costs more than a hundred missing pages.

Everything in [`docs/06-governance/02-quality-bar.md`](docs/06-governance/02-quality-bar.md)
exists to defend against that. Please read it before writing a single page.

## Licence

Code and tooling: **Apache-2.0**. Prose, examples and data: **CC BY-SA 4.0**.
Third-party material retains its own licence and is tracked in
[`sources/registry.yaml`](sources/registry.yaml) with its attribution obligations.
See [`docs/03-ingestion/01-license-compliance.md`](docs/03-ingestion/01-license-compliance.md).

