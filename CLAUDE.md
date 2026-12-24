# CLAUDE.md — operating instructions for AI agents in this repository

> Read [`START-HERE.md`](START-HERE.md) first for orientation. This file is the standing
> rule set that applies to *every* session, including yours.

## Project identity

**WEFIK Dev Docs** (`dev.wefik.in`) — a structured, versioned, machine-readable technical
knowledge base. This repository holds the plan, the schemas, the taxonomy, the source
registry and (from Phase 0) the application and content.

## Prime directive

**The content model is the product.** Before implementing any feature, ask whether it
strengthens or weakens the contract in `schemas/page.schema.json` and
`docs/02-content/00-content-model.md`. Features that weaken it are rejected regardless of
how good they look.

## Hard rules

1. **Licensing.** Never ingest, closely paraphrase, or "rewrite from" proprietary sources.
   Every external source must exist in `sources/registry.yaml` with a licence and attribution
   obligation recorded *before* any content derived from it is committed. W3Schools and
   similar are reference points for scope, never sources of text.
2. **Provenance.** Every normative technical claim carries a primary source in frontmatter.
   `source_url`, `last_verified`, `verified_against` and `contributors` are never dropped.
3. **Currency.** No page ships without a rendered `last_verified` date and the version it was
   verified against.
4. **Schema stability.** `schemas/*.json` are public interfaces. Changes require an ADR.
5. **Build gates.** Schema validation, link checking, accessibility and performance budgets
   are CI gates. Do not disable a gate to make a build pass — fix the content or the code.
6. **No fabricated technical detail.** If you do not know a signature, a default value, a
   version number or a browser-support fact, mark it `unverified` and leave a TODO. Inventing
   it is the single worst thing you can do here.

## Writing standards

Follow [`docs/02-content/04-style-guide.md`](docs/02-content/04-style-guide.md) exactly.
Summary of the parts agents get wrong most often:

- Second person, present tense, active voice. "You call `fetch()`", not "`fetch()` may be called".
- Lead with the answer. The first paragraph after the title answers the question the title asks.
- No marketing language. No "powerful", "seamless", "blazing fast", "simply", "just", "easy".
- Every code example must run. If it cannot be run in CI, it is marked `unverified: true`.
- Prefer a table to a list of pairs, and a list to a paragraph of commas.
- Never write "as of this writing" — write the date in `last_verified` and let the renderer say it.

## Decision hygiene

- Binding decision → `adr/NNNN-slug.md` from the template.
- Open proposal → `rfcs/NNNN-slug.md` from the template.
- Contradiction between plan and reality → open an issue, then an RFC. Do not diverge silently.

## Commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Local dev server, drafts included |
| `pnpm build` | Production build, drafts excluded (fails on schema, link, budget violations) |
| `pnpm build:preview` | The same with drafts, which the browser tests need |
| `pnpm validate` | Content validation only — fast feedback while authoring |
| `pnpm test` | Unit tests. A few seconds |
| `pnpm test:build` | Builds broken copies of the repository and checks that each is refused |
| `pnpm test:e2e` | Accessibility, keyboard, search, offline and layout, against a preview build |
| `pnpm verify:examples` | Execute every runnable code sample |
| `pnpm typecheck` · `pnpm lint` | Types · ESLint and Stylelint |
| `pnpm generate` | Regenerate types after changing `schemas/page.schema.json` |
| `pnpm wefik <command>` | Everything else: `grade --explain`, `new`, `links`, `budget`, `assemble`, `serve` |

Keep this table accurate. A stale command table wastes every future session's first ten minutes.

## Scope discipline

This repository is documentation, schemas and the docs site. It is **not** the place for the
WEFIK marketing site, unrelated internal tooling, or product code for other WEFIK properties.
If a task does not serve the knowledge base, it belongs elsewhere.

`products/` is the one exception: two documents about other WEFIK products, kept here for now. Nothing
is built from them, they are not part of the knowledge base, and they are no precedent for adding more.

## When you are unsure

Prefer: (a) checking the primary specification, (b) marking something unverified and moving
on, (c) opening an issue — in that order. Do not prefer guessing confidently. The entire
value of this project rests on readers being able to trust it, and a reader cannot tell the
difference between a fact you verified and one you invented.
