# Cost model

## The shape of the cost

The architecture is chosen so that **cost scales with build activity and content volume, not with
traffic**. Static assets on unmetered bandwidth and zero-egress object storage mean a traffic
spike is free.

That property is what makes an openly-downloadable corpus financially survivable. A metered-egress
architecture would make our own distribution strategy the thing that bankrupts us.

| Cost driver | Scales with | Controllable? |
|---|---|---|
| Static hosting | — (unmetered) | n/a |
| Object storage | Corpus size | Yes — compression, retention |
| Build minutes | Commit frequency × build duration | Yes — incremental builds |
| Hosted search | Query volume | Yes — Tier 1 absorbs most queries |
| Embeddings | Changed blocks | Yes — block-level hashing |
| **Human verification** | Pages published | **No — this is the real cost** |

## Infrastructure estimate

Order-of-magnitude, monthly, USD. Actual figures depend on provider pricing at the time; the
*ratios* are the useful part.

| Phase | Pages | Hosting | Storage | Build | Search | Vectors | Total |
|---|---|---|---|---|---|---|---|
| **0** — foundation | ~10 | $0 | $0 | $0 | $0 | $0 | **~$0** |
| **1** — first domains | ~2,000 | $0 | ~$1 | ~$10 | $0 (Tier 1) | ~$0 | **~$10** |
| **2** — machine surfaces | ~15,000 | $0–20 | ~$5 | ~$40 | ~$50 | ~$25 | **~$140** |
| **3** — breadth | ~50,000 | ~$20 | ~$15 | ~$120 | ~$150 | ~$50 | **~$355** |
| **4** — scale | ~150,000 | ~$20 | ~$40 | ~$300 | ~$400 | ~$100 | **~$860** |

Infrastructure is **not** the *cost* constraint on this project — though it does impose structural ceilings that force sharded deployment; see below. At 150,000 pages and meaningful traffic,
serving costs are roughly one engineer-day per month. Anyone who tells you the hosting is the hard
part has not costed the verification.

### Why hosting stays near zero in money

- Cloudflare Pages: unmetered bandwidth on static assets
- R2: zero egress — bulk downloads cost storage only
- D1 and Workers: generous free tiers at our query volumes
- No origin servers, no containers, no databases on the read path

> **Cheap is not the same as sufficient.** Hosting stays near zero in *money* and still binds in
> *structure*: a Pages site holds 20,000 files on Free and 100,000 on paid, and this corpus emits
> at least three files per page. The Free plan is exhausted at ~6,600 pages and the paid ceiling at
> ~33,000 — both below the Phase 3 target. Sharded deployment is required, and the monthly figures
> below assume it. The limits are tabulated, with sources, in
> [`../01-architecture/06-infrastructure.md`](../01-architecture/06-infrastructure.md#platform-ceilings--verified-and-they-bind-before-performance-does).
>
> The 500-builds/month Free limit is also below this document's own assumption of 20 commits a
> day. Pro is needed from the moment CI is real, not when traffic arrives.

### Build minutes — the first real cost

Build cost is `commits × build duration`. At 50,000 pages with a 10-minute build and 20 commits a
day, that is roughly 100 hours of CI a month.

Mitigations, which are the same ones that keep correction latency low:
- Incremental builds — rebuild only what changed
- Content-only changes skip the full test suite
- Projections run in a separate job, cached
- PR previews build only affected pages

## The real cost: verification

| Activity | Time per page | Notes |
|---|---|---|
| Source gathering | 10–30 min | Human; cannot be automated |
| Drafting (AI-assisted) | 2–5 min | Cheap |
| Structuring | 5–10 min | Partly automatable |
| **Verification** | **20–60 min** | **Human; the bottleneck** |
| Review | 15–30 min | Human |
| **Total human time** | **~1–2 hours per reference-grade page** | |

At 1.5 hours per page:

| Pages | Human hours | FTE-years (at 1,500 productive hours/yr) |
|---|---|---|
| 1,000 | 1,500 | ~1.0 |
| 10,000 | 15,000 | ~10 |
| 50,000 | 75,000 | ~50 |
| 150,000 | 225,000 | ~150 |

> **This table is the single most important number in the plan.** 150,000 reference-grade pages
> is roughly 150 person-years of verification. MDN reached its depth with a staffed team over two
> decades, and that is consistent with these figures rather than evidence against them.
>
> Any plan that assumes AI removes this cost is assuming AI can verify, which it cannot —
> see [`../05-ai/03-ai-authoring-loop.md`](../05-ai/03-ai-authoring-loop.md). AI reduces drafting
> from 60 minutes to 5. Drafting was never the expensive part.

### What this means for strategy

1. **Coverage targets must be set against actual verification capacity**, not against ambition.
   The roadmap's phase targets are derived from this table.
2. **Community contribution is not a nice-to-have**, it is the only path past a few thousand
   reference-grade pages. Everything about contribution friction matters more than it looks.
3. **Mechanically-verifiable content is disproportionately valuable** — examples checked by CI,
   compat data imported from CC0 datasets, cheatsheets generated from entity data. Prefer content
   whose verification can be automated.
4. **Pick domains where we can lead**, rather than spreading thin. 500 excellent pages in an
   uncontested domain beats 5,000 thin ones everywhere.
5. **The legacy tranche is unusually efficient**: historical content, once verified, has no
   staleness threshold. It is verified once and stays correct.

Point 5 is worth dwelling on. Framework pages need re-verification every 90 days — a recurring
cost forever. A COBOL page is verified once. For a project whose binding constraint is
verification hours, that difference is strategic, not incidental.

## Re-verification — the recurring cost

Verification is not one-off. Per the staleness thresholds:

| Domain class | Threshold | Re-verifications per page per year |
|---|---|---|
| Fast (frameworks, cloud, security) | 90d | ~4 |
| Medium (languages, data, runtimes) | 180d | ~2 |
| Slow (protocols, systems, CS) | 365d | ~1 |
| Historical | none | 0 |

Re-verification is faster than initial verification (10–20 min) but it never stops. **At 50,000
pages this is a standing load of roughly 15–25 FTE** before a single new page is written.

This is why the domain sequencing in
[`../02-content/08-coverage-map.md`](../02-content/08-coverage-map.md) front-loads durable
domains. It is also why framework coverage — the highest-traffic, most-requested content — is
deliberately last.

## Funding implications

Infrastructure can be funded by an individual. **Verification at scale cannot.** Realistic paths,
none of which may compromise the openness constraints in
[`../06-governance/00-governance-model.md`](../06-governance/00-governance-model.md):

| Path | Viability |
|---|---|
| Community contribution | Essential at scale; requires sustained reviewer capacity, which is itself a cost |
| Institutional sponsorship | Plausible for infrastructure-grade open corpora |
| Corporate contribution of domain expertise | Plausible where a vendor wants good docs for their ecosystem |
| Services around the corpus (hosted search, custom indexes) | Allowed, provided the corpus stays free |
| **Paywalling content** | **Prohibited** — it destroys citability, which is the strategy |

## Cost controls

- Build minute alerts at 80% of budget
- R2 lifecycle rules on old exports (30 days)
- Hosted search only after Tier 1 proves insufficient
- Embeddings re-generated for changed blocks only
- Bulk export promoted over API crawling, which moves heavy consumers onto the cheapest path

---

*Next: [SEO and distribution](03-seo-and-distribution.md).*
