# ADR-0005: Two-tier search

- **Status:** accepted
- **Date:** 2026-12-23
- **Deciders:** wefik-planning

## Context

Search is the primary interface — most readers never see the homepage. It must be instant for exact
entity lookup, work offline, and still handle typos and natural-language queries. No single engine
does all of that well.

## Decision

> **Tier 1** is Pagefind, built from the site output, running in the browser, working offline, and
> **never removed**. **Tier 2** is a hosted engine (Typesense or Orama, chosen at Phase 2) adding
> typo tolerance, synonyms and ranking control. The UI treats Tier 2 as an enhancement and falls
> back to Tier 1 silently on error or at a 300ms timeout.

## Consequences

### Positive
- Search always works — offline, on a bad connection, if the provider is down, if we stop paying
- Tier 1 cannot go stale: it is generated from the artefact being served
- Tier 2 can be experimented with, or dropped, without breaking anything
- Cost scales with Tier 2 query volume only, and Tier 1 absorbs most queries

### Negative
- Two search implementations to build and keep consistent
- Ranking differs subtly between tiers, so results can change when Tier 2 degrades
- Tier 1 index size grows with the corpus, though fragment loading bounds the per-query payload

### Neutral
- Symbol tokenisation must be implemented for both tiers

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Hosted only** | Breaks offline, which is a stated product property; creates a hard dependency on a vendor for the thing readers do most |
| **Static only** | No typo tolerance worth the name, no ranking control, weak on natural language |
| **Self-hosted Meilisearch/Elasticsearch** | An origin server and operational burden we have otherwise avoided entirely |

## Reversal

Cheap. Either tier can be swapped independently; the UI contract between them is small.

## Trigger for revisiting

Tier 1 index size making first load exceed the performance budget, or Tier 2 cost exceeding the
value it adds over Tier 1.
