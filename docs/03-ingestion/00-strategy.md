# Ingestion strategy

How external knowledge enters the corpus — legally, verifiably, and without compromising the
model that makes the corpus worth having.

## The core tension

To reach the breadth this project needs, we must build on work that already exists. To be
*citable ground truth*, every claim must be traceable, licensed and verified. These pull against
each other, and the resolution is a deliberate choice that costs us speed:

> **We ingest sources, not pages.** External material becomes *input to authoring*, never output.
> Nothing is republished as-is. Everything is normalised into our model and travels the full
> pipeline, including verification and human review.

This is strictly more expensive than scraping. It is the reason the corpus can be trusted,
cited, and used to ground models — and that is the entire product.

## Four ingestion modes

| Mode | What it is | Licence requirement | Review |
|---|---|---|---|
| **A — Primary authoring** | Written from specs, RFCs, source code, release notes | None (facts are not copyrightable) | Full |
| **B — Licensed adaptation** | Adapted from openly-licensed content | Compatible licence + attribution | Full |
| **C — Data import** | Structured datasets (compat data, version feeds) | Compatible licence | Automated + spot check |
| **D — Reference only** | Consulted for scope; nothing reused | Any | n/a |

**Mode A is the default and the backbone.** Facts about how software behaves are not subject to
copyright — a function's signature, a header's semantics, a syscall's error codes are facts.
What is protected is the *expression*. So we read the primary source, establish the facts, and
write our own expression of them. This is the same basis on which every reference work has always
operated.

**Mode D exists to be explicit about W3Schools and similar.** We look at them to understand what
developers expect to find. We take nothing.

## Source priority

Ordered by authority. Always prefer higher.

1. **Normative specifications** — ECMA-262, W3C/WHATWG, RFCs, POSIX, ISO SQL, Unicode
2. **Source code** — the implementation, commit-pinned. Definitive when the spec is silent
3. **Official release notes and changelogs** — authoritative on availability and versions
4. **Official vendor documentation** — authoritative about their own product
5. **Openly-licensed community corpora** — MDN (CC-BY-SA), BCD (CC0), tldr-pages (CC0)
6. **Everything else** — Mode D only

When sources disagree, source code wins over documentation, and the discrepancy is documented as
a caveat. A documented discrepancy between spec and implementation is one of the most valuable
things a reference can contain, because it is exactly what a developer hits in production and
cannot find anywhere.

## What we will never ingest

| Never | Reason |
|---|---|
| W3Schools | Proprietary |
| Stack Overflow answer text beyond brief quotation | CC BY-SA attribution obligations are impractical at scale and the provenance chain is unverifiable |
| Paywalled books and courses | Proprietary |
| Vendor docs with restrictive terms | Licence |
| AI-generated content from other systems | Unverifiable provenance; launders errors into our corpus with no way to trace them |
| Scraped aggregator output | Compounds upstream errors; forecloses verification |

The AI-generated row deserves emphasis. Ingesting model output means ingesting claims whose
origin cannot be established. Once that enters the corpus it is indistinguishable from verified
content, and the entire trust model collapses silently. See
[`../05-ai/04-provenance-and-trust.md`](../05-ai/04-provenance-and-trust.md).

## The registry gate

**Nothing is ingested before its source exists in
[`../../sources/registry.yaml`](../../sources/registry.yaml)** with:

- Canonical ID, name, URL
- Licence SPDX identifier (`licence_claimed`)
- **`licence_verified`, set only by a human who read the actual terms** — citation is blocked
  while this is `false`, which is how every entry currently ships
- Attribution requirement and the exact text
- Share-alike obligation, if any
- Permitted use (adapt / quote / data-only / reference-only)
- Pinning strategy

CI rejects any `sources[].id` in frontmatter that does not resolve in the registry. This is the
mechanism that makes licence compliance structural rather than a matter of someone remembering.

## Batch ingestion rules

For Mode B and C at scale:

1. Licence verified by a human and recorded before any automation runs
2. A pilot of ≤ 25 items is normalised and reviewed first
3. Normalisation mapping documented in `tooling/ingestion/mappings/`
4. Output lands on a batch branch, never `main`
5. Attribution injected automatically; CI verifies it is present
6. The batch enters the normal pipeline at stage 2 and is reviewed in slices
7. Rollback plan exists before ingestion starts — a single revertable commit range

Rule 2 is the cheap insurance: a systematic mapping error found at 25 items costs an afternoon;
found at 25,000 it costs the batch.

## Normalisation

External structure must be mapped into ours, never adopted. See
[`04-normalization.md`](04-normalization.md). The mapping is explicit, versioned and reviewable —
if a source's model does not map cleanly, that is a finding about either our model or the
source's reliability, and both are worth knowing.

## Attribution

Carried in frontmatter, rendered on the page, included in bundles and the API, and in the bulk
export. Attribution that exists only on the website fails the moment someone downloads a bundle —
which is a thing we actively encourage. See [`05-attribution.md`](05-attribution.md).

---

*Next: [Licence compliance](01-license-compliance.md) — read before touching any source.*
