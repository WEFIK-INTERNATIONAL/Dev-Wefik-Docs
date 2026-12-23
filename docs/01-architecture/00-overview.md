# Architecture overview

## The shape of the system

```
                            ┌─────────────────────────────┐
   PRIMARY SOURCES          │  AUTHORING + INGESTION       │
   specs · RFCs · source    │                              │
   release notes · open     │  content/**/*.mdx            │
   licensed corpora         │  + sources/registry.yaml     │
          │                 │  + taxonomy/*.yaml           │
          └────────────────►│                              │
                            └──────────────┬───────────────┘
                                           │
                            ┌──────────────▼───────────────┐
                            │  VALIDATION GATE  (blocking)  │
                            │  schema · links · licence ·   │
                            │  examples · a11y · budgets    │
                            └──────────────┬───────────────┘
                                           │
                            ┌──────────────▼───────────────┐
                            │  CANONICAL STORE              │
                            │  Git = source of truth        │
                            │  Build artefact = derived     │
                            └──────────────┬───────────────┘
                                           │
      ┌──────────────┬─────────────────────┼─────────────────┬──────────────┐
      ▼              ▼                     ▼                 ▼              ▼
┌──────────┐  ┌────────────┐      ┌──────────────┐   ┌────────────┐  ┌──────────┐
│  SITE    │  │  SEARCH    │      │  DATA API    │   │  AI SURFACE│  │ OFFLINE  │
│ static   │  │ static idx │      │ /api/v1/*    │   │ llms.txt   │  │ bundles  │
│ HTML+MD  │  │ + hosted   │      │ JSON, bulk   │   │ chunks+MCP │  │ PWA/zip  │
└──────────┘  └────────────┘      └──────────────┘   └────────────┘  └──────────┘
```

**The one idea to hold onto:** everything below the canonical store is a *projection*. The site
is not the product; it is the first of five renderers. Any feature that can only exist in the
HTML renderer is suspect by construction.

## Layers

### 1. Sources
Primary specifications, RFCs, commit-pinned source code, release notes, and openly-licensed
corpora recorded in [`../../sources/registry.yaml`](../../sources/registry.yaml). Nothing enters
without a licence record. See [`../03-ingestion/`](../03-ingestion/).

### 2. Authoring and ingestion
Content is MDX files in `content/`, one file per page, validated against
[`../../schemas/page.schema.json`](../../schemas/page.schema.json). Human-authored and
AI-assisted content go through the *same* pipeline and the same gates — there is no fast lane.
See [`02-content-pipeline.md`](02-content-pipeline.md).

### 3. Validation gate
Blocking. Schema conformance, link integrity, licence compliance, example execution,
accessibility and performance budgets. A failure fails the build. See
[`../../tooling/README.md`](../../tooling/README.md).

### 4. Canonical store
**Git is the source of truth.** Not a database, not a CMS. Rationale:

- Review, history, blame and provenance come free and are already the thing we need most
- Contributors already know the tools
- The corpus is forkable and mirrorable by anyone, which is the distribution strategy
- No operational database is on the critical path for *reading*

Derived databases exist (search index, compat tables, chunk store) and are always rebuildable
from Git. If a derived store is lost, we rebuild it; if Git is lost, the project is over —
so backup policy concentrates there.

### 5. Projections

| Projection | What it is | Primary consumer |
|---|---|---|
| **Site** | Static HTML, plus raw `.md` at `/{path}.md` | Humans, crawlers |
| **Search** | Static client index for instant lookup; hosted index for long-tail | Humans |
| **Data API** | `/api/v1/*` JSON + bulk corpus export | Tools, mirrors |
| **AI surface** | `llms.txt`, pre-chunked corpus with provenance, MCP server | Retrieval systems |
| **Offline** | PWA cache + downloadable per-domain bundles | Humans, offline tooling |

## Core architectural decisions

Each links to the ADR that makes it binding.

| Decision | Choice | ADR |
|---|---|---|
| Content format | MDX with strict frontmatter | [ADR-0002](../../adr/0002-mdx-as-authoring-format.md) |
| Source of truth | Git, files-on-disk | [ADR-0003](../../adr/0003-git-as-source-of-truth.md) |
| Rendering | Static-first SSG, islands only where interaction is required | [ADR-0004](../../adr/0004-static-first-rendering.md) |
| Framework | Astro | [ADR-0001](../../adr/0001-astro-as-site-framework.md) |
| Search | Two-tier: static index + hosted | [ADR-0005](../../adr/0005-two-tier-search.md) |
| Compat model | Generalised target matrix, BCD-inspired | [ADR-0006](../../adr/0006-generalised-compat-model.md) |
| Chunking | Build-time, deterministic, stable IDs | [ADR-0007](../../adr/0007-deterministic-chunking.md) |
| Hosting | Cloudflare Pages + Workers + R2 + D1 | [ADR-0008](../../adr/0008-cloudflare-platform.md) |

## Quality attributes, in priority order

Ordered deliberately — when two conflict, the higher one wins, and that is the whole point of
writing them in order.

1. **Correctness** — a wrong answer is worse than no answer
2. **Currency** — a stale answer presented as current is a wrong answer
3. **Speed of lookup** — the thing readers do most, measured against DevDocs
4. **Machine-consumability** — the differentiator that must not be traded away
5. **Accessibility** — a non-negotiable floor, not a feature
6. **Breadth** — valuable, but never at the cost of 1–5
7. **Visual polish** — genuinely matters for density and scanning; last in conflicts

## Constraints

- **No server-side rendering on the read path.** Static assets from the edge. The site must
  survive a traffic spike with no origin and no cost surprise.
- **No database on the read path.** Dynamic features (hosted search, API) are additive and
  degrade gracefully to static.
- **No reader tracking.** Aggregate, cookieless analytics only. See [`../07-operations/01-observability.md`](../07-operations/01-observability.md).
- **Readable without JavaScript.** All content, navigation and the compat tables. JS enhances
  search and filtering; it never gates content.
- **Build must stay tractable at 100k pages.** Incremental builds and content-layer caching are
  Phase 2 requirements, not optimisations. See [`06-infrastructure.md`](06-infrastructure.md).

## What this architecture deliberately does not have

| Absent | Why |
|---|---|
| A CMS | Review-by-pull-request is the quality mechanism; a CMS would route around it |
| An auth system on reads | Nothing to protect; every added surface is added risk |
| Server-rendered personalisation | See non-goals — reading is anonymous |
| A microservice topology | Content is a build artefact. There is no distributed state to coordinate |
| A queue or worker fleet | Ingestion is batch and offline; it runs in CI, not in production |

The simplicity here is intentional and defended. Most of the engineering difficulty in this
project is in the *content model* and the *verification loop*, not in the serving topology —
so the serving topology should be boring enough to ignore.

---

*Next: [Tech stack decision](01-tech-stack-decision.md).*
