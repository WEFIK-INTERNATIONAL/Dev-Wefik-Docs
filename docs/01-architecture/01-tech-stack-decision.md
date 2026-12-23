# Tech stack decision

These choices are **made**. They are recorded here with their reasoning so that the next engineer
does not spend a week re-deciding them, and so that if one is reversed, it is reversed knowingly.
Reversal requires an ADR.

## Summary table

| Layer | Choice | Alternatives rejected |
|---|---|---|
| Site framework | **Astro 5+** (content layer, MDX, islands) | Next.js, Docusaurus, VitePress, Hugo, Eleventy |
| Authoring format | **MDX** with strict, schema-validated frontmatter | Plain MD, AsciiDoc, reStructuredText, JSON |
| Validation | **Zod** in the content layer + **JSON Schema** as the public contract | Ad-hoc scripts, runtime-only checks |
| Styling | **Vanilla CSS with design tokens** (custom properties), no framework | Tailwind, CSS-in-JS, Sass |
| Interactive islands | **Preact** via Astro islands | React, Vue, Svelte, vanilla |
| Client search | **Pagefind** | Lunr, FlexSearch, MiniSearch |
| Hosted search | **Typesense** or **Orama Cloud** (decide at Phase 2) | Algolia, Elasticsearch, Meilisearch self-hosted |
| Hosting / CDN | **Cloudflare Pages** | Vercel, Netlify, GitHub Pages, S3+CloudFront |
| Edge compute | **Cloudflare Workers** | Lambda@Edge, Deno Deploy |
| Object storage | **Cloudflare R2** (bundles, exports, embeddings) | S3, GCS |
| Relational / analytics | **Cloudflare D1** (compat, coverage, metrics) | Postgres, SQLite-in-repo |
| Dynamic data / vectors | **Supabase** (`pgvector`) where a real DB is needed | Pinecone, Weaviate, Qdrant |
| Package manager | **pnpm** | npm, yarn, bun |
| Language | **TypeScript**, strict | JavaScript, Python for the site |
| Pipeline scripts | **TypeScript** (tsx); Python only for data science tasks | Bash at scale |
| CI | **GitHub Actions** | CircleCI, self-hosted |
| Diagrams | **Mermaid**, rendered at build time to SVG | Hand-drawn images, runtime Mermaid |

## The reasoning that matters

### Astro

Chosen because the read path must be **static HTML with zero required JavaScript**, and Astro
is the only mature framework whose *default* is that, rather than its escape hatch.

Specifically:
- **Islands.** Search, compat filtering and the version switcher are the only interactive parts.
  Astro ships JS for exactly those and nothing else. A Next.js or SPA approach inverts this
  default, and on a content site that inversion is paid on every page view.
- **Content layer.** First-class typed content collections with build-time schema validation.
  This is precisely the mechanism that makes rule **R3** (schema stability) enforceable rather
  than aspirational — an invalid page fails the build.
- **MDX with components.** We need `<Compat>`, `<Signature>`, `<Verified>` and
  `<ExampleRunner>` inside prose without inventing a templating language.
- **Multiple output formats.** Generating `/{path}.md`, `/api/v1/pages/{id}.json` and the chunk
  corpus from the same collection is a few lines, not a second pipeline.

Rejected alternatives, briefly:
- **Docusaurus / VitePress** — excellent for project documentation, structurally built around a
  sidebar-and-version model that does not fit an entity-centric corpus with eleven domains.
  Fighting their IA would cost more than building ours.
- **Next.js** — strong framework, wrong default. We would spend the project suppressing
  client-side React on pages that need none.
- **Hugo** — fastest builds by a wide margin, and genuinely tempting at 100k pages. Rejected
  because Go templates make the component-in-prose requirement painful and the TypeScript
  ecosystem for schema validation and pipeline tooling is where our other work lives.
- **Eleventy** — close second. Lighter and more flexible, but less structure out of the box for
  typed collections, which is the thing we most need to be rigid.

> **Risk, stated honestly.** Astro build times at ~100k pages are the main technical risk in
> this choice. Mitigation is in [`06-infrastructure.md`](06-infrastructure.md): content-layer
> caching, incremental builds, and domain-sharded builds. **Trigger for revisiting:** a cold
> full build exceeding 20 minutes. If it is breached and mitigations are exhausted, the
> fallback is Hugo for reference pages with Astro retained for interactive surfaces — ugly,
> but survivable, and better than discovering it at 100k pages with no plan.

### MDX, not Markdown

Plain Markdown cannot express a compatibility matrix, a parameter table with types and
defaults, or a verification banner without hand-authored HTML — which then cannot be validated
or re-rendered for other projections. MDX gives us components that are *structured data at
author time* and *renderable to any target*.

The cost is that MDX is not trivially parseable by third parties. We pay for that by publishing
the structured JSON projection, which is the canonical machine format. **Authors write MDX;
machines read JSON.**

### Vanilla CSS with tokens, not Tailwind

Not a stylistic preference — three concrete reasons:

1. **Density is a product requirement.** Cheatsheets must match devhints. Reference pages must
   present dense tables. That needs deliberate, hand-tuned typographic and spacing scales, which
   is exactly what a token system is and exactly what utility classes make diffuse.
2. **Content is authored in MDX by contributors who are not frontend engineers.** Semantic class
   names and element selectors are learnable; a utility vocabulary is a second thing to learn.
3. **Payload.** Hand-written CSS against a token system for a content site lands in single-digit
   kilobytes. That is within the budget in [`07-performance-budget.md`](07-performance-budget.md)
   with room to spare.

Tokens are defined once in [`../04-design/01-design-tokens.md`](../04-design/01-design-tokens.md)
and consumed as CSS custom properties.

### Pagefind for search

Pagefind indexes the *built output*, requires no server, loads its index in fragments so payload
scales with the query rather than the corpus, and works offline. For a static content site it is
the correct default.

It will not be sufficient forever — no typo tolerance worth the name, no ranking tuning, no
cross-field boosting. Hence the two-tier design in
[`04-search-architecture.md`](04-search-architecture.md): Pagefind is the floor that always
works and works offline; the hosted tier is the ceiling.

### Cloudflare as the platform

Pages for static hosting with unmetered bandwidth, Workers for the API and redirects, R2 for
bundles and exports with no egress fee, D1 for the compat and coverage tables that want SQL.
One platform, one account, no egress billing surprise on a corpus that is *designed* to be
downloaded in bulk.

Supabase is retained for anything genuinely relational or vector-backed — notably the
`pgvector` store behind the RAG evaluation harness in
[`../05-ai/02-rag-and-embeddings.md`](../05-ai/02-rag-and-embeddings.md) — because D1 is not
the right tool for embeddings at scale.

### TypeScript everywhere

One language across site, pipeline, validation and tooling. The schema types are *generated
from* `schemas/*.json`, so the contract and the code cannot drift. Python appears only for data
work (embedding evaluation, corpus statistics) where its libraries are decisive.

## Dependency policy

- **Minimal runtime dependencies.** Anything shipped to the browser is justified per-kilobyte
  against the performance budget.
- **No dependency for a solved problem.** Date formatting, slugification, and simple parsing are
  written and tested rather than imported.
- **Lockfile committed. Renovate weekly. Majors reviewed by a human.**
- **No dependency with an incompatible licence.** Checked in CI; see
  [`../03-ingestion/01-license-compliance.md`](../03-ingestion/01-license-compliance.md).

## Directory layout (from Phase 0)

```
.
├── src/
│   ├── components/      # Astro + Preact components
│   ├── layouts/         # one per page type
│   ├── pages/           # routes, incl. /api/v1 and /{path}.md
│   ├── lib/             # chunking, compat, taxonomy, provenance
│   └── styles/          # tokens.css, base.css, per-type CSS
├── content/             # the corpus (MDX)
├── schemas/             # public JSON Schemas
├── taxonomy/            # canonical vocabularies
├── sources/             # source registry
├── tooling/             # validation + ingestion CLIs
├── docs/                # this plan
└── public/              # static assets, llms.txt
```

Phase 0 built this on Astro 7. `src/pages/api/`, `src/lib/` chunking and `public/llms.txt` come with
the machine surfaces in [Phase 2](../08-roadmap/03-phase-2-machine-surfaces.md).

---

*Next: [Content pipeline](02-content-pipeline.md).*
