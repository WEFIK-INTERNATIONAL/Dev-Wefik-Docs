<div align="center">

# WEFIK Dev Docs

**The knowledge layer for software.**
A single, versioned, machine-readable reference for everything developers need to know —
from the ancient to the bleeding edge.

`dev.wefik.in`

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

It currently contains **no product code**. It contains the full engineering, content,
licensing, design, governance and operational plan, written so that a competent engineer —
human or AI — can read it end to end and start building without asking a single question.

Code arrives in Phase 0 (see [the roadmap](docs/08-roadmap/00-roadmap.md)). The plan arrives
first, on purpose. A knowledge base that is wrong about its own foundations cannot be fixed
later by shipping faster.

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
| [`tooling/`](tooling/) | `wefik` CLI specification, plus working prototype validators |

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
| **Phase** | Pre-Phase-0 — planning complete, implementation not started |
| **Planning documents** | 58 across nine sections |
| **Content pages published** | **0.** Six seed fixtures exist, all `status: draft`, all `confidence: unverified` |
| **Sources licence-verified** | **0 of 14** — the registry is a seed template; citation is blocked until a human reviews it |
| **Site** | Not deployed |
| **Working tooling** | Prototype validator and link checker, both running in CI |
| **Licence (code)** | Apache-2.0 — see [`LICENSE`](LICENSE) |
| **Licence (content)** | CC BY-SA 4.0; code samples CC0 — see [`LICENSE-CONTENT`](LICENSE-CONTENT) |

Those zeros are deliberate and are the point. Nothing here claims to be verified, because nothing
here has been. The gates that will enforce verification already run — see below.

## What already works

Not everything in this repository is prose. Three things are live and tested:

| | |
|---|---|
| **Schema enforcement** | All six seed pages validate against [`schemas/page.schema.json`](schemas/page.schema.json), including the per-type conditional requirements |
| **The Mode D guard** | A page citing W3Schools, Stack Overflow or any `mode: D` source is **rejected by CI** — in frontmatter `sources[]` *and* in `compat.targets[].source` |
| **Rejection is tested** | Six deliberately-invalid fixtures in [`tooling/prototype/fixtures/invalid/`](tooling/prototype/fixtures/invalid/), each asserted in CI to be rejected for its specific rule |
| **Link integrity** | Every relative link in this repository resolves; checked on every push |

A validator is only trustworthy once it has been shown to **fail**. Running one against good
content proves nothing — a validator that returns success unconditionally passes that test. Hence
the fixtures.

What the Mode D guard does **not** do: it blocks *citation* of a proprietary source. The real
W3Schools risk is uncited close paraphrase, which by construction leaves no registry entry to
catch. That remains a human review responsibility, not a gate.

Run them yourself:

```bash
pip install pyyaml jsonschema
python3 -I tooling/prototype/validate.py
python3 -I tooling/prototype/linkcheck.py
```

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

