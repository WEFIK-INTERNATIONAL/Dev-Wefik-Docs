# RFCs

Proposals that are **not yet decided**. An accepted RFC produces an
[ADR](../adr/); a rejected one stays here with its reason.

## Index

| RFC | Proposal | Status |
|---|---|---|
| [0001](0001-stable-identifiers.md) | Stable identifiers for pages and chunks | draft |
| [0002](0002-block-level-schema.md) | A block-level schema, so the Tier 1 gates can be computed | draft |
| [0003](0003-corrections-from-phase-0.md) | Corrections to the plan found while building Phase 0 | draft |
| [0004](0004-code-execution.md) | Running code next to the docs, with [its evidence](0004-evidence.md) | draft |

The first two came out of an adversarial review of the plan and are **Phase 0 decisions**: each is a
breaking schema change that costs six fixtures today and every page in the corpus later.

## When an RFC is required

| Change | RFC? |
|---|---|
| New domain | **Yes** |
| Schema change | **Yes**, then ADR |
| New page type or block type | **Yes**, then ADR |
| Exception to a non-goal | **Yes** |
| New ingestion source at scale (> 100 pages) | **Yes** |
| Framework, hosting or platform change | **Yes**, then ADR |
| Licensing policy change | **Yes** |
| Quality bar change | **Yes** |
| New topic in a domain | No — domain owner |
| New content | No |

## Process

```
draft → discussion (>= 7 days) → revise → decide → record → implement
```

The seven-day minimum is a floor. It exists so a proposal cannot be pushed through while the people
who would object are busy — which is the normal way bad architectural decisions get made.

Fast-tracking is possible for trivial, reversible changes with two maintainer approvals. It is
**not permitted** for anything touching the schema, licensing or the quality bar, however trivial
it looks: those are the three places where a small change has disproportionate reach.

## Rejected RFCs stay

The record of what we decided *not* to do, and why, is as valuable as the record of what we did. It
is what stops the same proposal arriving every six months.

See [`../docs/06-governance/04-rfc-process.md`](../docs/06-governance/04-rfc-process.md).
