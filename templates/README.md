# Authoring templates

One per page type. Use `pnpm wefik new <type> <path>`, which scaffolds a schema-valid page with
today's date and your handle filled in.

| Template | Type | Spec |
|---|---|---|
| [`reference.mdx`](reference.mdx) | `reference` | [page types](../docs/02-content/02-page-types.md#reference) |
| [`concept.mdx`](concept.mdx) | `concept` | [page types](../docs/02-content/02-page-types.md#concept) |
| [`guide.mdx`](guide.mdx) | `guide` | [page types](../docs/02-content/02-page-types.md#guide) |
| [`tutorial.mdx`](tutorial.mdx) | `tutorial` | [page types](../docs/02-content/02-page-types.md#tutorial) |
| [`recipe.mdx`](recipe.mdx) | `recipe` | [page types](../docs/02-content/02-page-types.md#recipe) |
| [`cheatsheet.mdx`](cheatsheet.mdx) | `cheatsheet` | [page types](../docs/02-content/02-page-types.md#cheatsheet) |

## Before you start

1. Read [`../docs/02-content/04-style-guide.md`](../docs/02-content/04-style-guide.md)
2. Read [`../docs/06-governance/02-quality-bar.md`](../docs/06-governance/02-quality-bar.md)
3. **Gather your primary sources first.** Do not write and then look for sources — that produces
   prose you then have to defend rather than claims you can support

## While writing

- `pnpm wefik validate <file>` for fast feedback
- `pnpm wefik grade --explain <page-id>` tells you exactly which criteria you have not met
- Leave `status: draft` until it is ready. Do not set `confidence: verified` yourself

## The fields authors get wrong

| Field | Mistake |
|---|---|
| `sources[].pinned_ref` | Left out. A URL alone is not provenance — the page behind it changes |
| `confidence` | Set to `verified` by the author. Only a verifier who is not the sole author sets this |
| `verified_against` | Vague. `node@22.9.0`, not `node` |
| `compat` | Written as prose in the body instead of as data |
| `summary` | Written as a hook instead of as the answer |
