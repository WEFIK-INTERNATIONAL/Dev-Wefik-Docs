# RAG and embeddings

We publish the chunk corpus so that others can build retrieval systems on it. We also maintain an
**internal evaluation harness**, because the only way to know whether the machine-readability work
is real is to measure whether a model grounded in our corpus answers better.

## What we build versus what we publish

| | Published | Internal only |
|---|---|---|
| Chunk corpus with provenance | ✅ | |
| Chunk manifest for incremental sync | ✅ | |
| Bulk export | ✅ | |
| Reference embeddings | ✅ (one open model) | |
| Evaluation question set | ✅ | |
| Evaluation harness and results | ✅ | |
| A hosted answer service | ❌ — non-goal | |

Publishing reference embeddings for one widely-available open model lets a consumer start without
re-embedding 150k chunks. Publishing the question set and the results lets anyone check our claim
instead of taking it on faith — which is the same standard we apply to our content.

## Why our corpus should retrieve better

Five structural properties, each traceable to a content-model decision:

1. **Self-sufficient chunks** — no lost antecedents, because the style guide forbids them
2. **Scope metadata** — version-specific claims cannot be generalised, because scope travels
3. **Uniform structure** — the same block types across every domain, so chunk boundaries are
   predictable
4. **Clean extraction** — no navigation chrome, no cookie notices, no boilerplate to strip
5. **Confidence signalling** — a retrieval system can downweight or exclude `unverified` chunks

Property 5 is unusual: most corpora offer no way to tell reliable content from speculative
content within the same source.

## Chunking

Deterministic and build-time; see [ADR-0007](../../adr/0007-deterministic-chunking.md).

```
for each block in page:
    if block.tokens > 1200:  split at semantic boundary (subheading, list item, example)
    if block.tokens < 200:   merge with the next sibling of the same type
    emit chunk with header, scope, provenance
```

**Header composition** — the mechanism behind guarantee G1:

```
{entity_name} — {block_label} ({primary_target} {version_scope})
```

Example: `Array.prototype.reduce() — Error conditions (JavaScript, ECMAScript 5+)`

The header is prepended to the embedded text, not just stored as metadata. It is what makes a
chunk retrievable by entity name even when the body never repeats it in full.

## Embeddings

| Decision | Choice |
|---|---|
| Reference model | A widely-available open embedding model, pinned by version |
| Dimensions | As the model defines; stored alongside |
| Store | Supabase `pgvector` (internal); exported as Parquet/NPY |
| Re-embed trigger | Block `content_hash` change only |
| Index | HNSW |

**Re-embedding on block hash, not page hash, is the economically load-bearing choice.** Without
it, a typo fix on a popular page re-embeds the whole page; across a corpus under active
maintenance, that is continuous, pointless cost — and cost is what stops maintenance from
happening.

## Hybrid retrieval

Pure vector search performs badly on exact identifier lookup — `reduce` and `reduceRight` embed
close together, and a developer searching one does not want the other. The recommended pattern,
which we document and use internally:

```
1. Lexical (BM25) on entity names and signatures  →  exact matches
2. Vector on chunk text                           →  conceptual matches
3. Reciprocal rank fusion
4. Filter by scope.targets against the user's version
5. Downweight confidence != verified
6. Downweight staleness
```

Steps 4–6 are only possible because scope, confidence and verification are data. That is the
practical payoff of the content model and the thing a scraped corpus cannot offer at any price.

## Evaluation harness

The honesty mechanism for the whole AI strategy.

### Question set

Versioned in the repository, in `eval/questions/`:

| Category | Count target | Example |
|---|---|---|
| Exact lookup | 200 | "What does `Array.prototype.reduce` throw on an empty array?" |
| Version-scoped | 150 | "Is the walrus operator available in Python 3.7?" |
| Cross-ecosystem | 100 | "What is the Python equivalent of JavaScript's `Array.map`?" |
| Conceptual | 150 | "Why does `Cache-Control: no-cache` still allow caching?" |
| Trap questions | 100 | Questions whose plausible answer is wrong |
| **Out-of-scope** | 100 | Questions we deliberately do not cover |

Each question has a reference answer, a source citation and an accepted-variation set.

**Trap questions** target known widespread misconceptions — the places where a model's parametric
memory confidently disagrees with the specification. They are the most informative category.

**Out-of-scope questions** test whether a grounded system correctly says "this corpus does not
cover that" instead of retrieving something adjacent and confabulating. A system that answers them
confidently has failed, and that failure is invisible to every other category.

### Metrics

| Metric | Definition | Target |
|---|---|---|
| Answer accuracy | Correct against the reference answer | > 90% |
| Citation accuracy | Cited source actually supports the claim | > 95% |
| Scope accuracy | Version scoping correct | > 95% |
| Abstention rate | Correctly declines out-of-scope questions | > 85% |
| Retrieval recall@5 | Correct chunk in the top 5 | > 90% |
| Hallucination rate | Claims not supported by any retrieved chunk | < 2% |

### Comparison baselines

Run the same question set against:
- Our corpus as the grounding source
- A scraped-web baseline
- The model with no retrieval at all

**If grounding in our corpus is not measurably better than the scraped baseline, the
machine-readability work has failed** and we need to know that in Phase 2, not Phase 5. That is
the point of running the comparison rather than only measuring ourselves.

### Cadence

- Full run at every phase gate
- Regression run weekly on a 200-question subset
- Results published at `/eval`, including the failures

Publishing the failures is deliberate. A reference that only publishes its wins is doing
marketing, and we would not accept that standard from a source we cite.

## What we ask of consumers

In `llms.txt` and the API docs — requests, not enforceable terms:

1. Respect `scope.targets` — do not generalise version-specific claims
2. Respect `confidence` — do not present `unverified` content as established
3. Respect `last_verified` — surface it to the user where currency matters
4. Cite using the provided `attribution` string
5. Use the bulk export rather than crawling

---

*Next: [AI authoring loop](03-ai-authoring-loop.md).*
