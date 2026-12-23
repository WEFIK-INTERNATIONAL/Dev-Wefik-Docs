# Roadmap

Five phases. Each has an exit gate that **must** pass before the next begins. Gates are not
ceremony — each one prevents a specific, expensive failure that becomes much harder to fix later.

## Overview

| Phase | Name | Focus | Exit condition |
|---|---|---|---|
| **0** | Foundation | Pipeline, schema, layouts, 6 seed pages | The whole pipeline works end to end on 6 pages |
| **1** | First domains | 3 domains, tranche 1, all 6 page types in real use | 3 domains ≥ 60% tranche 1, reference grade |
| **2** | Machine surfaces | Chunks, API, exports, MCP, hosted search, RAG eval | Grounded accuracy measurably beats the scraped baseline |
| **3** | Breadth | 6+ domains, legacy tranche, community, integrations | 6 domains ≥ 60%; community review capacity in place |
| **4** | Scale | All 11 domains, i18n unparked, institutional footing | Steady state: coverage grows faster than staleness |

No dates. Dates on a project whose binding constraint is human verification hours produce either
missed deadlines or dropped standards, and the second is fatal. **Phases advance on gates, not on
calendars.** The cost model's arithmetic is what makes this the honest framing — see
[`../07-operations/02-cost-model.md`](../07-operations/02-cost-model.md).

## Why this order

```
model → provenance → verification → machine surfaces → volume
```

This is the ordering argued for in
[`../00-vision/03-differentiators.md`](../00-vision/03-differentiators.md), and it is the single
most important structural decision in the plan.

**Volume last is counter-intuitive and non-negotiable.** Content produced against a wrong model
must be re-cut by hand, and the cost of that is proportional to the volume produced. A thousand
pages re-cut is a bad fortnight. Fifty thousand is the end of the project.

Phase 0 therefore proves the entire pipeline on **six pages**. If the content model is wrong, we
find out at a cost of six pages.

## Phase gates

Every gate requires:

1. All **Tier 1 metrics** at target ([`../00-vision/04-success-metrics.md`](../00-vision/04-success-metrics.md))
2. **Zero anti-metric breaches**
3. Manual accessibility testing passed (screen reader + keyboard + zoom)
4. Offline task set passing with the network disabled
5. The phase's specific exit conditions met
6. Runbooks rehearsed, including S1 content unpublish

An anti-metric breach **blocks the gate**, with no override. Each anti-metric is a leading
indicator of trust collapse, and a project that overrides them learns nothing from having defined
them.

## Phase detail

| Phase | Document |
|---|---|
| 0 | [Foundation](01-phase-0-foundation.md) |
| 1 | [First domains](02-phase-1-first-domains.md) |
| 2 | [Machine surfaces](03-phase-2-machine-surfaces.md) |
| 3 | [Breadth](04-phase-3-breadth.md) |
| 4 | [Scale](05-phase-4-scale.md) |

Risks across all phases: [Risk register](06-risk-register.md).

Gate reviews: [Phase 0](07-phase-0-gate-review.md), not passed.

## What is deliberately not in any phase

| Deferred | Unparks when |
|---|---|
| Translations | A locale meets the conditions in [`../02-content/07-translation-i18n.md`](../02-content/07-translation-i18n.md) |
| Mobile app | The PWA measurably fails a real use case |
| Interactive code execution | A bounded-cost, no-tracking sandboxing approach exists |
| Hosted search for third parties | The read API is stable at target availability |
| Anything in [non-goals](../00-vision/05-non-goals.md) | RFC, with evidence of what changed |

## Tracking

- Each phase has a milestone; each exit condition is an issue
- Phase gate reviews are written up and published
- Gate failures are published too — including which condition failed and why

Publishing gate failures follows the same logic as publishing the correction rate. A project whose
differentiator is honesty about gaps cannot have a private version of its own progress.

---

*Next: [Phase 0 — Foundation](01-phase-0-foundation.md).*
