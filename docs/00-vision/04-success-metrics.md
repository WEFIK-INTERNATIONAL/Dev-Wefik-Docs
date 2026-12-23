# Success metrics

Metrics exist to make us honest. Every metric below has a definition precise enough to
implement, a source of truth, and a target with a date. Anything we cannot measure, we do not
claim.

## Principles

1. **No vanity metrics.** Page count, word count and raw traffic are reported for context but
   are never targets. Both are trivially gamed and inversely correlated with quality at scale.
2. **Quality metrics gate quantity metrics.** A coverage target is only met if the pages
   counted toward it pass the quality bar.
3. **Everything is generated from the corpus**, not hand-maintained. If a metric needs a human
   to update a spreadsheet, it will be stale within a month and lie thereafter.

---

## Tier 1 — Trust metrics (the ones that actually matter)

| Metric | Definition | Source | Target |
|---|---|---|---|
| **Verified coverage** | % of published pages with `confidence: verified` on all normative blocks and at least one primary source | Corpus scan | ≥ 95% at all times |
| **Staleness rate** | % of published pages whose `last_verified` exceeds their domain staleness threshold | Corpus scan | < 10% |
| **Correction latency** | Median hours from a confirmed error report to a published fix | Issue tracker | < 72h |
| **Unsourced normative claims** | Count of normative blocks with no `sources[]` entry on published pages | CI gate | 0 (hard gate) |
| **Broken primary source links** | Published pages whose cited sources 404 | Weekly link check | 0 |

**Why these are Tier 1.** Every one of them is a measure of whether a reader can rely on us.
If all five hold and nothing else does, the project still has a future. If they fail, nothing
else saves it.

---

## Tier 2 — Coverage metrics

Measured in **entities documented to reference grade**, per domain, against a declared entity
universe. See [`../02-content/08-coverage-map.md`](../02-content/08-coverage-map.md).

> **Coverage targets live in the phase documents, not here.** This section defines *how* coverage
> is measured; each phase's exit gate states *what* it must reach. An earlier version of this
> document duplicated the numbers and they drifted one phase out of step with the roadmap —
> Phase 2's row held Phase 3's gate, and Phase 3's held Phase 4's. Two copies of a number is one
> copy too many, so the numbers now live in exactly one place:

| Horizon | Target |
|---|---|
| End of Phase 1 | [`../08-roadmap/02-phase-1-first-domains.md`](../08-roadmap/02-phase-1-first-domains.md) |
| End of Phase 2 | [`../08-roadmap/03-phase-2-machine-surfaces.md`](../08-roadmap/03-phase-2-machine-surfaces.md) — **no coverage criterion; Phase 2 is a design phase, not a volume phase** |
| End of Phase 3 | [`../08-roadmap/04-phase-3-breadth.md`](../08-roadmap/04-phase-3-breadth.md) |
| End of Phase 4 | [`../08-roadmap/05-phase-4-scale.md`](../08-roadmap/05-phase-4-scale.md) |
| Steady state | No domain with a declared universe below 40% coverage for more than two quarters |

**Reference grade** is defined in [`../06-governance/02-quality-bar.md`](../06-governance/02-quality-bar.md).
A stub does not count. This is the metric page-count inflation would corrupt, which is why the
definition is strict.

---

## Tier 3 — Utility metrics

Does it actually help someone?

| Metric | Definition | Target |
|---|---|---|
| **Time to answer (p50)** | Load → first meaningful answer visible, measured on a scripted lookup task set | < 1.5s |
| **Search success rate** | Queries where a result is opened and not followed by a reformulation within 20s | > 70% |
| **Zero-result rate** | Searches returning nothing | < 5% |
| **Answer completeness** | Scripted question set answerable from a single page without navigation | > 80% |

The lookup task set is versioned in the repository so the number is comparable over time and
against DevDocs, which is the benchmark for lookup speed.

---

## Tier 4 — Machine-consumption metrics

The differentiator that must be measured or it will quietly not happen.

| Metric | Definition | Target |
|---|---|---|
| **Chunk self-sufficiency** | % of chunks that answer their own question without sibling context, by rubric audit of a random sample | > 85% |
| **Attribution fidelity** | % of chunks carrying complete provenance (source, version scope, verification date) | 100% (hard gate) |
| **API availability** | Monthly uptime of the read API | > 99.5% |
| **Corpus export freshness** | Lag between site publish and bulk export | < 24h |
| **Grounded-answer accuracy** | Accuracy of a reference model answering a held-out question set using only our corpus as context | Tracked from Phase 2; target > 90% |

That last one is the real test of D4. If a model grounded in our corpus is not more accurate
than the same model grounded in scraped web content, the machine-readability work has failed
and we should know that early.

---

## Tier 5 — Ecosystem metrics

Reported, never targeted directly — they are outcomes, and targeting them distorts behaviour.

- Unique monthly readers, and the share arriving via search versus direct
- Corpus downloads and API consumers
- External citations: tools, papers, docs and AI systems that cite us as a source
- Contributors: first-time, returning, and reviewers
- Mirrors and forks

The single most meaningful signal in this tier is **external citation by other references**.
When another project cites us the way we cite specifications, we have become infrastructure.

---

## Anti-metrics

Things that, if they rise, indicate a problem regardless of what else improves:

| Anti-metric | Threshold | What it means |
|---|---|---|
| Confirmed factual errors per 1,000 published pages | > 2 | The verification process is not working |
| Stub-to-reference-grade ratio | > 0.3 | We are inflating coverage |
| Median page age without re-verification | > 365 days | Maintenance has stopped |
| Share of pages with a single contributor and no reviewer | > 20% | Review is being skipped |
| Pages with `confidence: unverified` in search top-10 | > 5% | Ranking is surfacing untrusted material |

Anti-metrics are reviewed at every phase gate. Any breach **blocks the phase gate** —
no exceptions, because every one of them is a leading indicator of trust collapse.

---

## Reporting

- A generated dashboard page, public, rebuilt on every deploy
- A monthly written review against Tier 1 and the anti-metrics
- Phase gates require all Tier 1 targets met and zero anti-metric breaches

If a metric is inconvenient, that is information. The failure mode to guard against is quietly
redefining a metric so it passes — so metric definitions live in this file, under version
control, and changes to them require an ADR like any other interface change.

---

*Next: [Non-goals](05-non-goals.md).*
