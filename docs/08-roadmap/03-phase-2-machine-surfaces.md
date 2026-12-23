# Phase 2 — Machine surfaces

**Goal:** make the corpus genuinely machine-consumable, and **prove it with measurement** rather
than asserting it.

This phase delivers differentiator **D4**, which is the most winnable of the nine because it is a
design problem rather than a volume problem.

## Deliverables

### Chunk corpus
- Deterministic build-time chunking per [ADR-0007](../../adr/0007-deterministic-chunking.md)
- Stable chunk IDs; **block-level content hashing**
- Self-sufficient headers with entity, scope and provenance
- `/api/v1/chunks/*` and the manifest

### Data API
Everything in [`../01-architecture/05-api-architecture.md`](../01-architecture/05-api-architecture.md):
pages, entities, compat, taxonomy, search, coverage, sources. Unauthenticated, cached, versioned.

### Bulk export
Nightly, compressed, checksummed, on R2. Corpus, chunks, compat, per-domain. Manifest with
hashes so mirrors can sync incrementally.

### MCP server
`search_docs`, `get_page`, `get_entity`, `check_compat`, `list_topics`, `get_coverage` — every
response carrying provenance.

### `llms.txt` and crawler policy
Published, with the bulk export promoted over crawling.

### Hosted search (Tier 2)
Typesense or Orama. Typo tolerance, synonyms, ranking tuned per
[`../01-architecture/04-search-architecture.md`](../01-architecture/04-search-architecture.md).
**Degrades silently to Tier 1** on error or at a 300ms timeout.

### Offline bundles
Per-domain archives on R2, with `ATTRIBUTION.txt`, scoped search index and compat data.

### RAG evaluation harness
The honesty mechanism. Question set in `eval/questions/`, including trap and out-of-scope
categories. Baselines: our corpus, a scraped-web baseline, and no retrieval.

## Exit gate

- [ ] Chunk corpus published; chunk IDs stable across an unrelated-edit test
- [ ] Block-level hashing verified: editing one block changes exactly one chunk hash
- [ ] Chunk self-sufficiency > 85% on a rubric audit of a random sample
- [ ] Attribution fidelity 100% — every chunk carries complete provenance
- [ ] API live, documented, meeting latency and availability targets
- [ ] Bulk export generating nightly, checksummed, with a working incremental-sync path
- [ ] MCP server live; `get_coverage` correctly reports non-coverage
- [ ] Hosted search live; fallback to Tier 1 demonstrated by disabling it in staging
- [ ] Offline bundles build; scripted offline task set passes with the network disabled
- [ ] **RAG eval: grounding in our corpus measurably beats the scraped-web baseline**
- [ ] Abstention rate > 85% on out-of-scope questions
- [ ] Hallucination rate < 2%
- [ ] Eval results published, failures included

## The gate that matters

> **If grounding a model in our corpus is not measurably more accurate than grounding it in
> scraped web content, the machine-readability work has failed.**

That is the whole thesis of D4, and this is the phase where it is either confirmed or falsified.
Discovering it here costs a redesign of the chunking contract. Discovering it at Phase 4 costs the
corpus.

If the gate fails, the correct response is to diagnose which guarantee is not holding —
self-sufficiency, scope, provenance or retrieval — and fix the contract before scaling content.
Not to proceed and hope volume compensates.

## Risks specific to this phase

| Risk | Mitigation |
|---|---|
| Chunking degrades answer quality versus whole pages | Eval harness measures both; chunk size and boundaries are tunable parameters |
| Chunk IDs churn on unrelated edits | Block-level hashing; explicitly tested |
| API becomes a cost centre | Static-first, aggressive caching, bulk export promoted over crawling |
| Hosted search outage degrades the site | Tier 1 fallback, tested by deliberate failure injection |
| Export licence obligations missed in bundles | CI check on every bundle for `ATTRIBUTION.txt` |

---

*Next: [Phase 3 — Breadth](04-phase-3-breadth.md).*
