# Tooling

Specifications for the `wefik` CLI and the ingestion pipeline. **The tools do not exist yet** —
building them is [Phase 0](../docs/08-roadmap/01-phase-0-foundation.md), except for the working
prototype in [`prototype/`](prototype/).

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
wefik validate [path]              schema + frontmatter rules (FM001-FM016)
wefik taxonomy check               topics, tags, targets, related[] resolution
wefik sources check                registry resolution, pinned_ref, licence_verified gate
wefik licence check                Mode D guard, attribution, dependency licences
wefik links --internal             internal link integrity
wefik links --external             external link liveness (weekly schedule, not per-PR)
```

`validate` must run in **under 5 seconds for a single file**. Authoring feedback that is slower
than that stops being used, and an unused validator enforces nothing.

### Content quality

```
wefik grade [--domain=X]           grade distribution across the corpus
wefik grade --explain <page-id>    exactly which criteria a page misses
wefik coverage [--domain=X]        coverage against declared universes
wefik stale [--threshold=N]        pages past their domain staleness threshold
wefik gaps [--by-demand]           undocumented entities, ordered by search demand
```

`grade --explain` is the contributor-experience feature that matters most. "Not reference grade"
is discouraging; "missing compat for `deno` and `bun`; example 2 needs `verify=run`" is a task.

### Examples

```
wefik verify:examples [path]       execute or parse every sample
wefik verify:examples --mode=run   only runnable ones
```

Each `verify` mode needs a runner per target. `verify=none` without a stated reason fails.

### Authoring

```
wefik new <type> <topic-path>      scaffold a schema-valid page
wefik chunk <page-id>              preview chunks as a retrieval system will see them
wefik budget                       performance budget enforcement
```

`wefik chunk` exists so authors can see whether their prose actually survives chunking. Writing
for chunk self-sufficiency is unintuitive and the fastest way to learn it is to look at the output.

### Projections

```
wefik build:chunks                 chunk corpus + manifest
wefik build:export                 bulk exports
wefik build:bundles                per-domain offline bundles
wefik build:compat                 compat tables to D1
```

### Ingestion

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

## Layout (from Phase 0)

```
tooling/
├── src/
│   ├── cli.ts
│   ├── validate/       schema, frontmatter, taxonomy, sources, licence
│   ├── grade/          quality grading
│   ├── chunk/          deterministic chunking
│   ├── compat/         version schemes and ordering
│   ├── ingest/         fetch, parse, map, normalise, emit
│   └── report/         coverage, staleness, gaps
├── prototype/          working Python prototype (see below)
├── prompts/            versioned authoring prompts
├── runbooks/           operational runbooks
└── ingestion/
    ├── parsers/        one per source
    └── mappings/       declarative source -> schema maps
```

## `prototype/`

Working reference implementations, so Phase 0 starts from tested logic instead of from prose.
**Port these to TypeScript; do not extend them in Python.**

| Script | Implements | Status |
|---|---|---|
| [`validate.py`](prototype/validate.py) | Schema conformance, FM003/004/005/006/007/010, the Mode D guard and the licence gate | Working, runs in CI |
| [`linkcheck.py`](prototype/linkcheck.py) | `wefik links --internal` | Working, runs in CI |

```bash
pip install pyyaml jsonschema
python3 -I tooling/prototype/validate.py
python3 -I tooling/prototype/linkcheck.py
```

`validate.py` validates all six seed pages and has been tested against deliberately broken input:
it correctly rejects a published page with null verification fields, an unknown tag, an unknown
compat target, and a page citing a Mode D source. The W3Schools guard works.

`linkcheck.py` currently passes across 319 relative links in this repository.

## Prompts

Versioned authoring prompts live in `prompts/`. **Changing a prompt changes every page drafted
afterwards**, so prompts are reviewed with the same seriousness as a schema change, and
`authoring.prompt_version` on each page records which one produced it. See
[`../docs/05-ai/03-ai-authoring-loop.md`](../docs/05-ai/03-ai-authoring-loop.md).

## Runbooks

| Runbook | Priority |
|---|---|
| `s1-content-unpublish.md` | **Highest** — needed under pressure, worst to improvise |
| `rollback.md` | High |
| `failed-deployment.md` | Medium |
| `search-index-rebuild.md` | Medium |
| `export-regeneration.md` | Low |
| `d1-restore.md` | Low |

The S1 runbook is written and rehearsed at every phase gate.
