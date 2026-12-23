# Phase 4 — Scale

**Goal:** all eleven domains in production, and the project on a footing where **coverage grows
faster than staleness accumulates**.

This is the phase where the project either becomes infrastructure or becomes a large stale corpus.
The distinguishing factor is not volume; it is whether maintenance is funded and staffed.

## Deliverables

### Content
- All 11 domains with tranche 1 started
- ≥ 4 domains at ≥ 90% tranche 1
- Legacy tranche a recognised, cited resource
- `infrastructure`, `cs`, `frameworks` and `practice` brought into active coverage

`frameworks` arrives last by design. It is the highest-churn domain — roughly four
re-verifications per page per year — and committing to it earlier would consume the verification
capacity the durable domains need. By Phase 4 the foundation exists to absorb that recurring cost.

### Sustainability — the actual deliverable
- Institutional footing: funding for maintenance, not only for growth
- Re-verification capacity measured against the standing load and demonstrably sufficient
- Succession: more than one person able to perform every critical role
- A fork-ability check: a third party can stand up a working mirror from published artefacts alone

### Product maturity
- API v1 stable, with consumers in production
- Mirrors operating
- External citations from other references and tools
- i18n unparked if its conditions are met ([`../02-content/07-translation-i18n.md`](../02-content/07-translation-i18n.md))

## Exit gate — steady state

Phase 4 does not "complete". It transitions to steady state, which requires:

- [ ] All 11 domains active; ≥ 4 at ≥ 90% tranche 1
- [ ] **Coverage growth rate > staleness growth rate**, sustained over two quarters
- [ ] Re-verification load fully covered by available capacity, with headroom
- [ ] Staleness rate < 10% at full corpus size
- [ ] Verified coverage ≥ 95% at full corpus size
- [ ] Correction latency median < 72h, sustained
- [ ] No domain below 40% of its declared universe for more than two quarters
- [ ] Every critical role has more than one qualified holder
- [ ] A third party has successfully built a working mirror from published artefacts
- [ ] External citations by at least three independent projects or tools
- [ ] Funding covers maintenance for at least 12 forward months

## The metric that defines success

> **Coverage growth rate > staleness growth rate.**

If pages go stale faster than new pages are verified, the corpus is shrinking in real terms no
matter what the page count says. This single ratio is the project's long-term health indicator,
and it is the one that distinguishes a living reference from an abandoned one that is still being
served.

It is also the metric most likely to be quietly ignored, because page count will still be rising.

## The long-term risk

The most likely failure for this project is not a dramatic error. It is **quiet abandonment**: a
corpus that was accurate in 2027, still served in 2031, with nobody re-verifying it.

Defences:

| Defence | Mechanism |
|---|---|
| Visible staleness | Readers see the age even if no maintainer is left to announce it |
| Automated re-verification issues | The work queue builds itself |
| Open licence + bulk export | The corpus can be forked and continued by anyone |
| Published health metrics | Decline is visible publicly, early |
| Succession requirement | No single point of failure in any role |

The staleness banner is the most important of these. It means a corpus that stops being maintained
**degrades honestly** rather than silently misleading readers for years — which is precisely the
failure this entire project exists to correct.

## Beyond Phase 4

Options, each requiring an RFC:

- Translations at scale
- Interactive examples with a bounded-cost sandbox
- Formal standards-body or foundation relationship
- Domain expansion beyond the eleven
- Hosted services around the corpus, with the corpus still free

None are assumed. The project's success condition is a trustworthy, current, machine-readable
corpus — not an expanding product surface.

---

*Next: [Risk register](06-risk-register.md).*
