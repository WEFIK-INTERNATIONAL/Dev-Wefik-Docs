# Tooling

The `wefik` command enforces the rules in `docs/`. Run it as `pnpm wefik <command>`. Commands marked
with a phase do not exist yet.

## Why the tooling matters more than it looks

Three of this project's load-bearing guarantees are only real because a tool enforces them:

| Guarantee | Enforced by |
|---|---|
| No unsourced normative claim is published | `wefik validate` + `wefik sources check` |
| No proprietary source is ever cited | The Mode D guard in `wefik licence check` |
| The quality bar is actionable, not demoralising | `wefik grade --explain` |

Discipline does not survive scale. Schemas and gates do. That is the whole argument for building
these before writing content.

## `wefik`

TypeScript, run with `tsx`, installed as a workspace binary.

### Validation

```
wefik validate [path]              schema, frontmatter and body rules
wefik taxonomy check               topics, tags, targets, related[] resolution, universes
wefik sources check                registry entries, pinned_ref, licence_verified gate
wefik licence check                Mode D guard, attribution, dependency licences
wefik links --internal             links in Markdown files, and in dist/ when it is built
wefik links --external             liveness of cited sources (weekly schedule, not per-PR)
```

`validate` must run in **under 5 seconds for a single file**. Authoring feedback that is slower
than that stops being used, and an unused validator enforces nothing.

A draft may be unfinished. Where a rule below says *draft: warning*, it is an error for every other
status.

| Code | Rule |
|---|---|
| `SCHEMA` | Frontmatter matches `schemas/page.schema.json` |
| `FM001`–`FM016` | See the [frontmatter spec](../docs/02-content/03-frontmatter-spec.md#validation-rules). `FM009` for an entity whose topic has no universe — *draft: warning* |
| `CV001`–`CV006` | See [versioning and compatibility](../docs/02-content/06-versioning-and-compat.md#validation). `CV001` and `CV002` report as `FM007` and `FM008`. `CV006` — *draft: warning* |
| `BK001` | The blocks the page type requires are present |
| `BK002` | Component data is valid, and the body is valid MDX |
| `BK003` | One h1, and no skipped heading level |
| `BK004` | The page is not more confident than its least-verified block |
| `EX001` | `verify="none"` states a reason |
| `EX002` | Every example has code, a known verify mode, and a version to run on |
| `EX003` | Files an example `requires` exist |
| `EX004` | Examples run, or parse, and print what the page shows (`verify:examples`) |
| `LN001`, `LN002` | Internal links lead somewhere a reader can open. Cited sources answer |
| `LC001` | No Mode D source is cited, drafts included |
| `LC002` | Cited licences were read by a person — *draft: warning* |
| `LC003` | No dependency has a blocked licence. One that needs review is a warning |
| `LC004` | Registry entries are complete, attribution text included once signed off |
| `ST001` | No word from the style guide's banned list, in text outside code |
| `T0`–`T6` | Taxonomy rules, as numbered in [taxonomy](../docs/02-content/01-taxonomy.md#design-rules). `T0`: the domains match the schema |
| `UN001`, `RD001`, `UR001` | Universe sizes add up. Redirects lead to pages. No two pages share a URL |
| `PB001` | Payload budgets (`budget`) |
| `SM001` | A live deployment answers as it should (`smoke`) |

### Content quality

```
wefik grade [--domain=X]           grade distribution across the corpus
wefik grade --explain [page-id]    exactly which criteria a page misses
wefik coverage [--domain=X]        Phase 1: coverage against declared universes
wefik stale [--threshold=N]        Phase 1: pages past their domain staleness threshold
wefik gaps [--by-demand]           Phase 1: undocumented entities, ordered by search demand
```

`grade --explain` is the contributor-experience feature that matters most. "Not reference grade"
is discouraging; "missing compat for `deno` and `bun`; example 2 needs `verify=run`" is a task.
Criteria only a person can judge are listed with a `?`.

### Examples

```
wefik verify:examples [path]       execute or parse every sample
wefik verify:examples --mode=run   only runnable ones
```

A sample tagged `node@22` runs on Node 22 and nothing else. When that version is not installed, Docker
provides it, without network access. When neither can, the check fails. Samples get no environment
variables beyond `PATH`.

Code fences in running text have no tag. JavaScript, Python, Bash and JSON ones are parsed anyway, and
the rest are counted and listed. Runners for `typecheck` and `lint` do not exist yet, so using those
modes fails.

### Authoring

```
wefik new <type> <topic-path>      scaffold a page that passes validation
wefik budget                       payload budgets on dist/
wefik serve [--port=4321]          serve dist/ with its headers and redirects
wefik smoke <url>                  check a live deployment
wefik chunk <page-id>              Phase 2: preview chunks as a retrieval system will see them
```

`wefik chunk` will exist so authors can see whether their prose actually survives chunking. Writing
for chunk self-sufficiency is unintuitive and the fastest way to learn it is to look at the output.

### Projections — Phase 2

```
wefik build:chunks                 chunk corpus + manifest
wefik build:export                 bulk exports
wefik build:bundles                per-domain offline bundles
wefik build:compat                 compat tables to D1
```

### Ingestion — Phase 1 and later

```
wefik ingest fetch --source=X --ref=Y
wefik ingest parse --source=X
wefik ingest map --source=X
wefik ingest emit --source=X --out=staging/
wefik ingest report --source=X
```

Per [`../docs/03-ingestion/03-pipeline-spec.md`](../docs/03-ingestion/03-pipeline-spec.md). Each
stage is idempotent and independently re-runnable, so a mapping change does not force a re-fetch.

## Exit codes

| Code | Meaning |
|---|---|
| 0 | Pass |
| 1 | Validation failure |
| 2 | Configuration error |
| 3 | Licence violation — **always fails the build** |
| 4 | Budget breach |

Licence violations get their own code so CI can treat them differently from ordinary failures.
They are never warnings.

## Layout

```
tooling/
├── bin/wefik.mjs        entry point
├── src/
│   ├── cli.ts           commands, output, exit codes
│   ├── lib/             reads pages and vocabularies; converts authored MDX
│   ├── validate/        schema, rules, dependency licences
│   ├── compat/          version schemes and ordering
│   ├── grade/           quality grading
│   ├── generated/       types from schemas/page.schema.json
│   └── *.ts             links, examples, budget, scaffolding, local server, smoke test
├── runbooks/            operational runbooks
└── prototype/           superseded Python prototypes
```

The site imports `lib/`, `validate/` and `grade/` from here, so a page is read and judged by the same
code everywhere.

## `prototype/`

The Python scripts Phase 0 started from. `wefik` replaces both, nothing runs them, and they can be
deleted.

## Prompts — Phase 1

Versioned authoring prompts will live in `prompts/`. **Changing a prompt changes every page drafted
afterwards**, so prompts are reviewed with the same seriousness as a schema change, and
`authoring.prompt_version` on each page records which one produced it. See
[`../docs/05-ai/03-ai-authoring-loop.md`](../docs/05-ai/03-ai-authoring-loop.md).

## Runbooks

| Runbook | For |
|---|---|
| [`s1-content-unpublish.md`](runbooks/s1-content-unpublish.md) | Dangerous content. Needed under pressure, worst to improvise |
| [`rollback.md`](runbooks/rollback.md) | A release that breaks the site |
| [`failed-deployment.md`](runbooks/failed-deployment.md) | First set-up, and failing deploy jobs |

Runbooks for exports and the D1 database come with those parts, in Phase 2. The S1 runbook is
rehearsed at every phase gate.
