# ADR-0009: One validation engine, and YAML bodies converted before MDX

- **Status:** proposed
- **Date:** 2026-12-23
- **Deciders:** maintainers (drafted by an AI agent, which may propose but not decide)

## Context

The frontmatter contract is `schemas/page.schema.json`. The plan also asks for a Zod schema in Astro's
content layer that mirrors it, and for a command line validator, and says neither may drift from it.

Authors write parameters, errors and steps as YAML inside components. MDX reads that text as Markdown,
and a type such as `Array<T>` or `{ a: string }` stops its parser.

## Decision

> We will validate frontmatter in one place, `tooling/src/validate/schema.ts`, which runs the JSON
> Schema itself through Ajv. Astro's Zod schema calls it, and so does `wefik validate`. We will convert
> authored MDX to standard MDX with one function, `toStandardMdx()`, before any Markdown parser sees
> it, and the validator then uses the same parser as the site.

## Consequences

### Positive
- There is no second copy of the contract, so nothing can drift. TypeScript types are generated from
  the schema, and a test fails when they are out of date
- The site and the validator cannot disagree about what a page contains
- Every failure carries its `FM###` or `CV###` code in both places
- A documented default of `0.10` stays `0.10`, because YAML values are read as text

### Negative
- `.mdx` files with YAML bodies are not standard MDX. Editor plugins may mark `Array<T>` in a type as
  an error, and a third party needs our converter to compile the files. The JSON projection planned
  for Phase 2 is the format meant for them
- The body parser comes from Satteri, the engine Astro 7 ships. Its version has to move with Astro's

### Neutral
- `zod` no longer describes the shape of a page, only that the schema accepted it

## Alternatives considered

| Alternative | Why not |
|---|---|
| Generate Zod code from the JSON Schema | Generators do not cover `if`/`then`, which carries every per-type rule. The generated file would be a second copy to keep in step |
| A remark or Satteri plugin for the YAML | Plugins run after parsing, and parsing is what fails |
| Write parameters as JSX props or child components | Harder to write and to review, and it means rewriting the templates and seed pages |

## Reversal

Cheap for the validator. For the YAML bodies it is a mechanical rewrite of every page that has one, so
the cost grows with the corpus.

## Trigger for revisiting

A second consumer that has to parse the source files directly, or an MDX release that reads YAML
component bodies itself.
