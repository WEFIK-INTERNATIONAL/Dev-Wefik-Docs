# RFC-0002: A block-level schema, so the Tier 1 gates can be computed

- **Status:** draft
- **Author:** wefik-planning
- **Opened:** 2026-12-23
- **Discussion closes:** 2026-12-30

## Summary

Two of the five Tier 1 trust metrics are specified per *block* and cannot be computed, because
there is no block-level data model. This proposes `schemas/block.schema.json`.

## Motivation

Found by adversarial review and confirmed against the schema. The plan specifies block-level
provenance in at least five places:

- [`04-success-metrics.md`](../docs/00-vision/04-success-metrics.md), Tier 1, **hard gate**:
  *"Unsourced normative claims | Count of **normative blocks** with no `sources[]` entry on
  published pages | CI gate | 0 (hard gate)"*
- Tier 1 again: *"Verified coverage | % of published pages with `confidence: verified` **on all
  normative blocks**"*
- [`03-differentiators.md`](../docs/00-vision/03-differentiators.md), D1: *"`confidence` …
  **per normative block**"*
- [`03-frontmatter-spec.md`](../docs/02-content/03-frontmatter-spec.md): *"Block-level
  `confidence` overrides page-level for that block"*
- [`00-content-model.md`](../docs/02-content/00-content-model.md): *"A statement missing any of
  these is **not publishable** … as a CI gate"*

[`page.schema.json`](../schemas/page.schema.json) has **no block representation at all**.
`confidence` is a single page-level enum; `sources` is one flat page-level array with no linkage to
any block; `additionalProperties: false` forbids adding one ad hoc. There is no `block.schema.json`.

Confirmed against the fixture: `reduce.mdx` renders `<Signature>`, `<Params>`, `<Returns>`,
`<Errors>`, `<Caveat>` and `<Performance>`, and **not one carries a `confidence` or `sources`
attribute** — nothing defines what attributes they may carry.

So the two Tier 1 metrics the plan calls *"the ones that actually matter… if they fail, nothing
else saves it"* are, as specified, uncomputable. The schema is frozen behind an ADR requirement
(CLAUDE.md rule 4), so a builder discovers this after the fix has become expensive.

## Proposal

Add `schemas/block.schema.json` defining the attribute contract every MDX block component accepts:

```jsonc
{
  "id":         "string, unique within the page — also the chunk anchor (see RFC-0001)",
  "normative":  "boolean, default varies by block type",
  "confidence": "verified | inferred | unverified — overrides page level",
  "sources":    "array of source ids, each resolving into the page's frontmatter sources[]",
  "scope":      "optional target set, where the block is narrower than the page"
}
```

Defaults by block type, so authors annotate the exception rather than every block:

| Block type | `normative` default |
|---|---|
| `signature`, `params`, `returns`, `errors`, `compat` | `true` |
| `caveat`, `security`, `performance` | `true` |
| `prose`, `example`, `note` | `false` |

Then: reference it from `page.schema.json`, teach `validate.py` to parse block attributes out of
the MDX, implement FM011 against it, and update the six seed fixtures.

## Principles and non-goals this touches

- **CLAUDE.md rule 4 (schema stability)** — a schema change, hence this RFC then an ADR.
- **R7 (content-model churn)** — this is precisely the risk R7 names. Doing it now costs six
  fixtures; doing it after Phase 1 costs re-cutting every page.

## Maintenance cost

| Activity | Hours/quarter |
|---|---|
| Keeping block defaults aligned with the block vocabulary | ~1 |
| Authoring overhead for per-block annotation | ~4 (falls as defaults absorb the common cases) |
| **Total** | **~5** |

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Do nothing** | Two hard gates stay uncomputable and the plan keeps claiming them |
| Weaken the metrics to page level | Honest, and abandons D1 — per-claim provenance is the differentiator |
| Infer `normative` from block type only | Most of the value for a fraction of the cost. **Worth considering as the smaller version** — but it cannot express a non-normative `caveat` or a sourced `prose` paragraph |

## Is there a smaller version?

Yes: type-derived `normative` with no per-block override, plus a `sources` attribute only. That
computes both Tier 1 metrics and defers `confidence` and `scope` overrides. Recommended if
discussion stalls.

## Migration

Six fixtures. Free today.

## Open questions

1. Does `sources` on a block reference frontmatter entries by id, or restate them? (Reference —
   restating invites drift.)
2. Can a block be `normative: true` with `sources: []` while the page is `status: draft`? (Yes;
   the gate is on *published*.)
3. Does the chunker read block attributes directly, making this and RFC-0001 a single change?
