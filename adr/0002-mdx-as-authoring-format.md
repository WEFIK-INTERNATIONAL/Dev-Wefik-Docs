# ADR-0002: MDX as the authoring format

- **Status:** accepted
- **Date:** 2026-12-23
- **Deciders:** wefik-planning

## Context

Pages must express structured data — parameter tables with types and defaults, compatibility
matrices, verification metadata — in a form that is authorable by hand, validatable at build time,
and renderable to HTML, Markdown, JSON and retrieval chunks.

Plain Markdown cannot express these without hand-authored HTML, which then cannot be validated or
re-rendered for other projections.

## Decision

> We will author in **MDX** with strict, schema-validated YAML frontmatter, using components for
> every structured block.

## Consequences

### Positive
- Structured blocks are data at author time and renderable to any target
- Frontmatter validates against `schemas/page.schema.json`; invalid pages fail the build
- Authors keep writing prose in Markdown, which contributors already know

### Negative
- **MDX is not trivially parseable by third parties.** We pay for this by publishing structured
  JSON as the canonical machine format: authors write MDX, machines read JSON
- Components must be available to any tool that renders content, which couples authoring to the
  component set
- A malformed component breaks the build, which is correct but raises the authoring floor slightly

### Neutral
- Requires a component inventory to be designed before bulk authoring, which the plan already does

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Plain Markdown** | Cannot express compat matrices or parameter tables as data without raw HTML |
| **AsciiDoc** | More expressive than Markdown, far smaller contributor base |
| **reStructuredText** | Powerful directives, steep learning curve, weak JS tooling |
| **Pure JSON/YAML content** | Machine-perfect, hostile to write. Prose would suffer and prose is where concept pages live |

## Reversal

Moderate. Frontmatter is portable YAML; prose is Markdown. Converting component blocks to another
representation is a mechanical migration over a known, closed set of block types — which is one
reason the block vocabulary is closed and ADR-gated.

## Trigger for revisiting

Third-party consumers reporting that the JSON projection is insufficient and that they need to
parse source files directly. That would indicate the JSON projection is incomplete, which is the
real bug.
