# ADR-0007: Deterministic build-time chunking with block-level hashing

- **Status:** accepted
- **Date:** 2026-12-23
- **Deciders:** wefik-planning

## Context

A large and growing share of reads are mediated by retrieval systems. Those systems chunk whatever
they are given, usually badly: context lives in surrounding prose, version scope is implicit, and
provenance is absent. We can chunk deliberately instead.

Separately, a corpus under active maintenance is re-embedded constantly if chunk identity is tied
to the page rather than the block.

## Decision

> Chunks are **derived at build time, deterministically**, one per content block, with stable IDs
> of the form `{page-id}#chunk-{n}`, a self-sufficient header, attached provenance and scope, and a
> **content hash computed over the block, not the page**.

## Consequences

### Positive
- Chunks are correct when quoted in isolation, which is the state most readers now encounter them in
- **Editing one block invalidates exactly one chunk.** A typo fix does not force re-embedding the
  whole page, which is what makes external mirroring economically rational — and cheap mirroring is
  what replaces scraping
- The manifest enables incremental sync: fetch, diff hashes, pull only what moved
- Chunk quality is a property we control and can measure, not a property of someone's scraper

### Negative
- Authors must write for chunk self-sufficiency — naming the subject again instead of "it". This
  reads as mildly repetitive to someone reading top-to-bottom. **We accept that trade deliberately:
  one reader is slightly bored, every other consumer is correct**
- Block boundaries sometimes split a claim that spans blocks; splitting rules need tuning
- Chunking parameters become a public interface once consumers depend on chunk IDs

### Neutral
- Adds a build step and an artefact to publish

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Let consumers chunk** | Abandons the differentiator and guarantees bad chunks, since page HTML is full of chrome and implicit context |
| **Fixed-size token windows** | Splits mid-claim; destroys block semantics; no stable identity |
| **Page-level hashing** | Every typo fix re-embeds the whole page. Continuous pointless cost, and cost is what stops maintenance from happening |
| **Runtime chunking via API** | Compute on the read path for a deterministic transform of static content |

## Reversal

Moderate, but it breaks consumers who pinned chunk IDs — so it is governed by API versioning, not
by a quiet change.

## Trigger for revisiting

The RAG evaluation harness showing that whole-page context outperforms our chunks at the Phase 2
gate. That would mean a guarantee is not holding, and the contract gets fixed before content scales.
