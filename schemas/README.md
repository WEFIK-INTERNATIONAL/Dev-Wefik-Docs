# Schemas

Machine-enforced contracts. **These are public interfaces** — our API, offline bundles, mirrors
and third-party AI systems depend on them. Changes require an ADR.

| Schema | Governs | Explained in |
|---|---|---|
| [`page.schema.json`](page.schema.json) | Page frontmatter | [frontmatter spec](../docs/02-content/03-frontmatter-spec.md) |
| [`entity.schema.json`](entity.schema.json) | Entities — the model's pivot | [data model](../docs/01-architecture/03-data-model.md) |
| [`compat.schema.json`](compat.schema.json) | Support matrices | [versioning and compat](../docs/02-content/06-versioning-and-compat.md) |
| [`chunk.schema.json`](chunk.schema.json) | Derived retrieval units | [machine-readable contract](../docs/05-ai/01-machine-readable-contract.md) |

## Enforcement

1. **Build-time** — a Zod schema in Astro's content layer mirrors `page.schema.json`. An invalid
   page fails the build. This is the primary mechanism; everything else is secondary.
2. **CLI** — `wefik validate` for fast local feedback while authoring.
3. **Generated types** — TypeScript types are generated from these files, so the contract and the
   code cannot drift.

The Zod schema does not restate the JSON Schema. It runs it, through the same function as
`wefik validate`. A second copy of a contract diverges; the only question is when. See
[ADR-0010](../adr/0010-one-validation-engine.md).

## Rules not expressible in JSON Schema

Several validation rules need corpus-wide context and are implemented in the validator. They keep
the same `FM###` / `CV###` codes as the frontmatter spec so failures are traceable:

| Code | Rule |
|---|---|
| `FM003` | `sources[].id` resolves in `sources/registry.yaml` |
| `FM005` | `tags[]` exist in `taxonomy/tags.yaml` |
| `FM006` | `topic` exists in `taxonomy/topics.yaml` |
| `FM007` | `compat.targets[].target` exists in `taxonomy/targets.yaml` |
| `FM008` | Version strings valid under the target's declared scheme |
| `FM009` | `related[].target` resolves to an existing page or entity |
| `FM011` | Published pages with normative blocks have at least one source |
| `FM012` | `last_verified` is not in the future and not before `created` |
| `FM013` | `confidence: verified` requires `verified_by` ≠ sole author |
| `FM016` | Licence obligations satisfied for every cited source |
| `CV003` | `since` ≤ `until` under the target's version ordering |
| `CV006` | Reference pages cover the domain's required target set |

`FM008` and `CV003` are the ones that cannot be approximated. `3.10 > 3.9` is false under string
comparison and true under every scheme we use, so version ordering comes from the target
definition, never from a default comparison.

## Versioning

`schema_version` is semver.

| Change | Version impact |
|---|---|
| Add an optional field | minor |
| Add an enum value | minor |
| Make an optional field required | **major** |
| Remove a field | **major** |
| Change field semantics | **major** |
| Tighten validation | **major** |

A major bump means `/api/v2/`, with v1 served for at least 12 months.

## Changing a schema

1. RFC, if the change affects consumers
2. ADR recording the decision
3. Bump `schema_version`
4. Migration script for existing content
5. Regenerate the types: `pnpm generate`
6. Announce in the changelog; for a major, at least 6 months before v1 retirement
