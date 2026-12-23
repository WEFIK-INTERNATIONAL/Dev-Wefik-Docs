# Risk register

Risks ordered by **expected damage**, not by probability. Each has an owner, a mitigation already
present in the plan, and a trigger that says when to act.

Severity: **S1** existential · **S2** severe · **S3** significant · **S4** manageable.

---

## R1 — Volume without verification (S1)

**The single most likely cause of failure.** AI makes it possible to generate 100,000 pages that
look like a reference and are not one. Every page would have a signature, a parameter table,
plausible compat data and a confident tone. Some fraction would be wrong and **nobody, including
us, would know which**.

| | |
|---|---|
| **Probability** | High — the incentive is enormous and the result looks like success |
| **Damage** | Total. The corpus becomes unfalsifiable: too large to audit, too plausible to doubt |
| **Mitigations** | Verification-ratio cap (hard gate); twenty-page rule; bulk-generation guard with first-slice review; `confidence` field; reference-grade coverage definition; stub-ratio anti-metric |
| **Trigger** | Verification ratio below 1.0 over a rolling 30 days → bulk generation halts automatically |
| **Owner** | Maintainers |

> If this project fails, the most likely post-mortem sentence is: *"someone decided generating
> 50,000 pages was faster than verifying 500."* They would have been right about the speed.

---

## R2 — Wrong security guidance published (S1)

| | |
|---|---|
| **Probability** | Medium — security content is hard and looks deceptively simple |
| **Damage** | Reaches production, persists for years, and destroys credibility across the whole corpus |
| **Mitigations** | Security reviewer role with no exception clause; secure-by-default sample rules; S1 correction path with 1-hour unpublish; domain deferred if reviewers unavailable |
| **Trigger** | Any security page without a security reviewer → blocked, no override |
| **Owner** | Security reviewers |

The asymmetry justifies the strictness: a wrong parameter description costs an afternoon; wrong
cryptographic guidance ends up in production and stays there.

---

## R3 — Licence violation at scale (S1)

| | |
|---|---|
| **Probability** | Medium — the CC BY-SA → CC0 sample trap is subtle and easy to hit |
| **Damage** | Propagates into every mirror and download; cannot be recalled |
| **Mitigations** | Registry gate; Mode D guard; per-sample licence field; attribution checks across all projections; annual licence re-verification; legal review before the first Mode B ingestion at scale |
| **Trigger** | Any CI licence-check failure → build blocked |
| **Owner** | Maintainers |

---

## R4 — Quiet abandonment (S1)

The corpus is accurate in 2027, still served in 2031, nobody re-verifying.

| | |
|---|---|
| **Probability** | **High over a long horizon** — this is how most documentation projects end |
| **Damage** | Becomes the exact problem the project exists to solve |
| **Mitigations** | Staleness banners (degrade honestly); automated re-verification issues; published health metrics; open licence + bulk export so it can be forked; succession requirement at Phase 4 |
| **Trigger** | Staleness rate > 10%, or coverage growth < staleness growth for two quarters |
| **Owner** | Maintainers |

---

## R5 — Verification capacity never reaches scale (S2)

Roughly 1.5 human hours per reference-grade page. 50,000 pages is ~50 person-years.

| | |
|---|---|
| **Probability** | High — this is simple arithmetic, not a risk in the usual sense |
| **Damage** | Coverage targets unreachable; ambition and reality diverge publicly |
| **Mitigations** | Contribution ladder with genuinely small rungs; review capacity built before recruitment; preference for mechanically-verifiable content; durable domains front-loaded; honest coverage reporting |
| **Trigger** | Re-verification load exceeds capacity at any phase gate → narrow scope rather than let staleness climb |
| **Owner** | Domain owners |

The honest response to this risk is **narrowing scope**, not working harder. A project that
publicly covers six domains excellently beats one that covers eleven badly.

---

## R6 — Build times become unmanageable (S2)

| | |
|---|---|
| **Probability** | Medium — Astro at 100k pages is the main technical unknown |
| **Damage** | Build time governs correction latency, a Tier 1 metric. A 40-minute build means a typo fix takes 40 minutes to reach readers |
| **Mitigations** | Content-layer caching; incremental builds; domain-sharded builds; projections off the critical path |
| **Trigger** | Cold build > 20 min with mitigations applied → ADR to reconsider the renderer for reference pages |
| **Owner** | Engineering |

---

## R7 — The content model proves wrong (S2)

| | |
|---|---|
| **Probability** | Medium — it is a design made before implementation, so it is wrong somewhere |
| **Damage** | Proportional to the volume produced before discovery |
| **Mitigations** | Phase 0 proves it on six pages; Phase 1 at thousands; `schema_version` and migration tooling; RFC path for model changes |
| **Trigger** | Any block type that cannot render in all five projections; any recurring need for a field that is "optional and usually empty" |
| **Owner** | Maintainers |

The entire phase ordering exists to bound this risk. Finding the flaw at six pages is a week;
at fifty thousand it is the project.

---

## R8 — Machine-readability bet does not pay off (S3)

| | |
|---|---|
| **Probability** | Medium — the field is moving and conventions may shift |
| **Damage** | The primary differentiator loses force; the corpus is still good, just less distinctive |
| **Mitigations** | RAG eval harness measures it rather than assuming it; the Phase 2 gate falsifies it early; the content model stays valuable for human readers regardless |
| **Trigger** | Phase 2 gate: grounded accuracy not beating the scraped baseline |
| **Owner** | Engineering |

Note that this risk is *survivable*. Even if no AI system ever uses the corpus, a verified, dated,
structured reference is still better than what exists. The bet is upside, not foundation.

---

## R9 — Scope creep (S3)

| | |
|---|---|
| **Probability** | High — every individual proposal will be reasonable |
| **Damage** | Attention diverted from the corpus, which is the only thing that compounds |
| **Mitigations** | Explicit non-goals with reasons; RFC requirement to name the principle being contradicted; mandatory maintenance-cost estimate in person-hours |
| **Trigger** | Any work beginning without an RFC where one is required |
| **Owner** | Maintainers |

---

## R10 — MDN-comparison disappointment (S3)

Readers and contributors expect MDN-level depth on web APIs and find us thin.

| | |
|---|---|
| **Probability** | High |
| **Damage** | Reputational; discourages contributors who conclude the project is not serious |
| **Mitigations** | Honest coverage reporting with denominators; explicit positioning away from web-API depth; cross-linking to MDN rather than competing; leading in domains MDN does not cover |
| **Trigger** | Recurring feedback comparing us unfavourably on web APIs specifically |
| **Owner** | Maintainers |

The mitigation is honesty, not catch-up. Telling someone "MDN is better here, and here is the link"
builds more credibility than a thin page claiming parity.

---

## R11 — Search quality below DevDocs (S3)

| | |
|---|---|
| **Probability** | Medium |
| **Damage** | Lookup is what readers do most. Losing on it loses the habit |
| **Mitigations** | Two-tier search; symbol tokenisation; exact-match ranking; scripted lookup task set benchmarked against DevDocs; smoke tests on every deploy |
| **Trigger** | Lookup task set regression, or p50 time-to-answer > 1.5s |
| **Owner** | Engineering |

---

## R12 — Key-person dependency (S3)

| | |
|---|---|
| **Probability** | High in early phases — unavoidable with a small team |
| **Damage** | Project stalls if one person stops |
| **Mitigations** | Everything written down (this repository is the mitigation); open licence; succession requirement at Phase 4 |
| **Trigger** | Any critical role with a single holder at a Phase 3+ gate |
| **Owner** | Maintainers |

This repository exists in significant part to mitigate R12. A plan this detailed is how a project
survives the departure of the person who conceived it.

---

## R13 — Hosting or platform dependency (S4)

| | |
|---|---|
| **Probability** | Low |
| **Damage** | Downtime, or a forced migration |
| **Mitigations** | Static output is portable by construction; no proprietary runtime on the read path; bulk export enables mirrors; DNS failover plan |
| **Trigger** | Platform pricing or policy change affecting unmetered bandwidth or zero-egress storage |
| **Owner** | Engineering |

---

## R14 — Community conflict (S4)

| | |
|---|---|
| **Probability** | Medium at scale |
| **Damage** | Reviewer attrition, which is the binding constraint |
| **Mitigations** | Code of conduct, enforced; written conflict resolution; decisions explained in writing; revocation with stated reasons |
| **Trigger** | Reviewer attrition, or any unresolved conflict older than 30 days |
| **Owner** | Maintainers |

---

## Review

The register is reviewed at every phase gate. New risks are added; closed risks are retained with
the reason they closed. Triggers that fired, and what was done, are recorded.

A risk register that is written once and never revisited is documentation theatre. This one has
triggers tied to measured metrics specifically so that it stays operational.

---

*Roadmap complete. Back to the [README](../../README.md).*
