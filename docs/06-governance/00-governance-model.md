# Governance model

Governance exists to keep the quality bar intact as the number of contributors grows. A project
of this scope dies from one of two causes: nobody contributes, or everybody contributes without a
standard. Governance is the defence against the second, and it must not become the cause of the
first.

## Principles

**G1 — The quality bar is not negotiable; the process around it is.** If a process step is
blocking good work, change the step. If a quality standard is blocking work, the work is not ready.

**G2 — Decisions are written down.** An unrecorded decision will be re-litigated, and eventually
reversed by someone who did not know it was made.

**G3 — Authority follows demonstrated judgement**, not tenure or volume. Someone who has written
twenty excellent pages in a domain knows more about that domain's standards than someone who has
written two hundred mediocre ones.

**G4 — Disagreement is resolved by evidence**, specifically by primary sources. "The spec says X"
ends a technical argument. It does not end a scope or priority argument, which is why those have
a different process.

**G5 — No single person can publish unreviewed content**, including maintainers. Especially
maintainers, who have the fewest people checking them.

## Roles

See [`03-roles.md`](03-roles.md) for the full definition.

| Role | Can | Cannot |
|---|---|---|
| **Reader** | Report errors, request content | — |
| **Contributor** | Submit content and fixes | Merge |
| **Verifier** | Set `confidence: verified` in their domains | Merge their own verifications |
| **Reviewer** | Approve PRs in their domains | Change the schema or taxonomy |
| **Domain owner** | Set tranches, approve topics, grant verifier status in their domain | Change cross-domain policy |
| **Maintainer** | Merge, change schema and taxonomy via ADR, grant roles | Publish unreviewed content |

## Decision types

| Type | Instrument | Who decides | Reversible? |
|---|---|---|---|
| Content | PR review | Reviewer in domain | Easily |
| Technical, binding | **ADR** | Maintainers | With a superseding ADR |
| Proposal, open | **RFC** | Discussion → maintainers | n/a |
| Taxonomy change | Taxonomy PR + ADR for renames | Domain owner / maintainers | Expensive — URLs |
| Schema change | **ADR required** | Maintainers | Expensive — public interface |
| Scope change | RFC → ADR | Maintainers | Hard |
| Policy (licensing, quality bar) | RFC → ADR | Maintainers | Hard |

The "reversible?" column is the useful one. **Cheap-to-reverse decisions are made quickly;
expensive ones get process.** A content disagreement can be fixed in an afternoon. A taxonomy
rename propagates into URLs, bookmarks, citations, mirrors and third-party indexes.

## ADRs

[`adr/`](../../adr/), from [`adr/0000-template.md`](../../adr/0000-template.md). An ADR records a
decision that is now **binding**. Required for:

- Any change to `schemas/*.json`
- Any change to the domain list
- Any taxonomy rename
- Framework, hosting or platform changes
- Licensing policy changes
- Performance-budget exceptions
- Adding a page type or block type

An ADR is short: context, decision, consequences, alternatives considered. It is not a design
document; it is a record of what was chosen and why, so the next person does not reopen it blind.

## RFCs

[`rfcs/`](../../rfcs/), from [`rfcs/0000-template.md`](../../rfcs/0000-template.md). For proposals
that are not yet decided. Required for:

- New domains
- Significant scope changes or exceptions to a non-goal
- New ingestion sources at scale
- Anything contradicting a stated principle

Process: draft → discussion (≥ 7 days) → maintainer decision → ADR if accepted.

The seven-day minimum exists so that a proposal cannot be pushed through while the people who
would object are busy.

## Conflict resolution

| Conflict | Resolution |
|---|---|
| Technical fact | Primary source wins. Source code beats documentation. Discrepancies documented as caveats |
| Style | Style guide wins. If the guide is silent, the reviewer decides and the guide is updated |
| Scope | Domain owner. Escalates to RFC if cross-domain |
| Priority | Domain owner, informed by search demand and coverage data |
| Two reviewers disagree | Third reviewer. Then domain owner |
| Contributor vs. reviewer | Domain owner. Decision explained in writing |

**Technical conflicts are the easy ones** — a primary source settles them. Scope and priority
conflicts are harder because they are genuine judgement calls, which is why they route to a named
person rather than to consensus. Consensus on priority produces either paralysis or whatever the
loudest person wanted.

## Contribution flow

```
issue (optional) → branch → PR → automated gates → review → verification → merge
```

- Automated gates must pass before human review. **Reviewer time is the scarcest resource** in
  the project and must not be spent on things a machine can catch
- Review within 7 days, or the PR is reassigned
- Content PRs need one domain reviewer; schema and taxonomy PRs need two maintainers
- Verification may be done by the reviewer if they are a verifier in that domain, but not by the
  author

## Scaling

| Contributors | Governance |
|---|---|
| 1–5 | This document; maintainers review everything |
| 5–25 | Domain owners appointed; verifier status granted |
| 25–100 | Domain teams; weekly review rotation; RFC process active |
| 100+ | Elected steering group; formal appeals; funded maintenance |

**Do not build governance ahead of need.** A steering group for five contributors is theatre, and
theatre discourages the contributors you have. Each tier is adopted when the previous one visibly
strains.

## Funding and independence

The corpus is openly licensed and fully downloadable, which means it cannot be captured — if
stewardship ever degrades, the corpus can be forked and continued by anyone.

Any funding arrangement is constrained by:

- **No paywalls on content.** Ever. It contradicts the citability that is the entire strategy
- **No sponsored content.** A sponsored page in a reference destroys the reference
- **No reader tracking as a revenue source**
- Any commercial relationship is disclosed publicly

These constraints are in the governance document rather than a business plan because that is where
they are hard to quietly drop.

## Code of conduct

[`CODE_OF_CONDUCT.md`](../../CODE_OF_CONDUCT.md). Enforced. Technical excellence does not excuse
behaviour that drives away the contributors the project needs.

---

*Next: [Editorial review](01-editorial-review.md).*
