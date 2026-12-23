# RFC-0001: Stable identifiers for pages and chunks

- **Status:** draft
- **Author:** wefik-planning
- **Opened:** 2026-12-23
- **Discussion closes:** 2026-12-30
- **Resulting ADR:** would supersede part of [ADR-0007](../adr/0007-deterministic-chunking.md)

## Summary

`page.id` and `chunk_id` are published as stable public interfaces and are both constructed from
values that are expected to change. Neither is stable. This proposes decoupling identity from
location.

## Motivation

Found by adversarial review of the plan, and confirmed against the files. Two concrete defects:

**1. `chunk_id` is positional.** [`00-content-model.md`](../docs/02-content/00-content-model.md)
specifies `{page-id}#chunk-{n}` "with `n` derived from block position", and
[`chunk.schema.json`](../schemas/chunk.schema.json) encodes `^.+#chunk-\d+$` described as "stable
across unrelated edits (guarantee G2)".

An ordinal derived from position is not stable under insertion. Insert a `caveat` at position 2 of
a 40-block page and chunks 2–40 all renumber. Guarantee G5 makes this happen *without* any authored
insertion: "oversized blocks split at semantic boundaries; undersized merge with a sibling", so a
typo fix that pushes a block past 1,200 tokens splits it and renumbers everything after.

This falsifies the guarantee the plan says matters most — *"G2 is the one that determines whether
anyone actually keeps an index in sync with us"* — and ADR-0007 commits chunk IDs as a public
interface *"governed by API versioning, not by a quiet change"*, so every ordinal shift is a
breaking API change.

**2. `page.id` is immutable and derived from a mutable field.**
[`03-frontmatter-spec.md`](../docs/02-content/03-frontmatter-spec.md) declares `id` as
`{type}/{domain}/{topic}/{slug}` and **immutable**, and `validate.py` enforces the derivation
(FM010). But `topic` is expressly mutable: domain owners "approve new topics within the domain",
tranche assignment is "revisited quarterly", and `_redirects.yaml`'s own worked example is
`reason: "Topic renamed per ADR-00NN"`.

So a topic rename simultaneously *forces* an `id` change (CI rejects the old one) and *forbids* it
(immutable). Because `chunk_id` embeds `page_id`, a topic rename also churns every chunk ID in that
topic. `_redirects.yaml` covers URLs; nothing covers IDs.

## Proposal

**Separate identity from location.** Three changes:

1. **`id` becomes opaque and assigned once** — a ULID, or a content-independent slug minted at
   creation and never derived from anything. FM010 changes from "id equals the path" to "id is
   unique and has never changed", checked against a committed `content/_ids.yaml` ledger.
2. **URL is derived from `type`/`topic`/`slug`**, as now, and renames are absorbed by
   `_redirects.yaml`, which already exists for exactly this.
3. **`chunk_id` becomes `{page-id}#{block-type}-{block-slug}`**, where `block-slug` is the stable
   anchor the renderer already emits — the repository's own chunk example carries
   `"canonical_url": ".../reduce/#errors"`, so the stable anchor exists and is simply not used as
   the identifier. Repeated block types within a page disambiguate with an author-assigned `id`
   attribute on the block.

For G5's merge rule, one of two resolutions, to be decided in discussion:

- **(a)** Drop the merge rule. Undersized chunks ship undersized, marked `is_tail` where relevant.
- **(b)** Keep it, and define a merged chunk as hashing over its constituent block set, accepting
  that the Phase 2 gate wording changes from "editing one block changes exactly one chunk hash" to
  "…exactly one chunk hash per edited block".

(a) is simpler and preserves G2 exactly. (b) preserves retrieval quality for short blocks. The
author leans (a), because G2 is load-bearing and chunk size is tunable elsewhere.

## Principles and non-goals this touches

- **ADR-0007** is partially superseded. Its chunking determinism and block-level hashing survive;
  its ID construction does not.
- **Schema stability (CLAUDE.md rule 4)** — this is a breaking change to two schemas. It is
  cheap now and expensive after content exists, which is the argument for doing it in Phase 0.
- **D4 (machine-readable contract)** depends on these IDs being what they claim.

## Maintenance cost

| Activity | Hours/quarter |
|---|---|
| Maintaining the `_ids.yaml` ledger | ~1 (tooling-maintained; review only) |
| Block `id` attributes on repeated block types | ~2 (authoring overhead, amortised) |
| **Total** | **~3** |

Against the cost of *not* doing it: every topic rename and every block insertion becomes a breaking
API change for every downstream mirror, in perpetuity.

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Do nothing** | The guarantees are published as fact and are false. Downstream consumers pin chunk IDs on our word |
| Keep positional IDs, version the API on every renumber | A breaking version bump per typo fix. Makes mirroring irrational, which is the behaviour the whole chunk contract exists to encourage |
| Make `topic` immutable instead | Taxonomies are wrong at first and must be fixable; `_redirects.yaml` exists because the plan already knows this |

## Is there a smaller version?

Yes, and it may be enough: keep `id` derived but drop `topic` from the derivation, making it
`{type}/{domain}/{slug}` with slug unique per domain. That fixes the immutability contradiction
without a ledger. It does not fix positional `chunk_id`, which is the more damaging half.

## Migration

Six seed pages and no published chunks. **The migration is free today and will never be cheaper.**

## Open questions

1. ULID or human-readable slug? Opaque IDs are stable but hostile in URLs — though these IDs are
   not URLs, so the objection may not apply.
2. Does `entity.schema.json`'s `entityId` need the same treatment? It embeds a topic path too.
3. Should `_redirects.yaml` grow an `id_changes` section for the pre-1.0 period, or is "IDs never
   change" enforceable from the start?
