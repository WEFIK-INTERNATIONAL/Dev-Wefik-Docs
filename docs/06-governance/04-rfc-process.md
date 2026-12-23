# RFC process

For proposals that change the project's direction, scope or contracts. An RFC is for things that
are **not yet decided**; an ADR records what **has been** decided.

## When an RFC is required

| Change | RFC? |
|---|---|
| New content | No |
| New topic in a domain | No — domain owner |
| New domain | **Yes** |
| Schema change | **Yes**, then ADR |
| New page type or block type | **Yes**, then ADR |
| Exception to a non-goal | **Yes** |
| New ingestion source at scale (> 100 pages) | **Yes** |
| Framework, hosting or platform change | **Yes**, then ADR |
| Licensing policy change | **Yes** |
| Quality bar change | **Yes** |
| Performance budget exception | No — ADR with an expiry date |
| Taxonomy rename | No — ADR plus redirects |

## Process

```
1 DRAFT       author writes rfcs/NNNN-slug.md from the template, opens a PR
2 DISCUSS     ≥ 7 days, in the PR
3 REVISE      author incorporates feedback; open questions resolved or listed
4 DECIDE      maintainers: accept / reject / defer, with a written reason
5 RECORD      accepted → ADR; rejected → RFC kept with the reason
6 IMPLEMENT   tracked as an issue referencing the ADR
```

The seven-day minimum is a floor, not a target. It exists so a proposal cannot be pushed through
while the people who would object are busy — which is the normal way bad architectural decisions
get made.

## Required sections

From [`rfcs/0000-template.md`](../../rfcs/0000-template.md):

1. **Summary** — one paragraph
2. **Motivation** — what problem, with evidence. Not "it would be nice"
3. **Proposal** — specific enough to implement
4. **Which principles or non-goals this touches** — named explicitly, with links
5. **Maintenance cost** — **person-hours per quarter, ongoing**
6. **Alternatives considered** — including doing nothing
7. **Migration** — what happens to existing content and consumers
8. **Open questions**

### On section 5

Maintenance cost is required and must be a number. Most rejected proposals are rejected here.

Build cost is paid once by whoever is excited about the idea. Maintenance is paid forever by
whoever is still around. A proposal that cannot estimate its ongoing cost has not been thought
through, and the estimate itself usually changes the author's mind.

### On section 4

Naming the principle or non-goal you are contradicting is required precisely because it is
uncomfortable. An RFC that quietly contradicts a non-goal without mentioning it is how a scope
boundary erodes — one reasonable-looking exception at a time.

## Decision criteria

Maintainers weigh:

1. **Does it serve the mission?** — the knowledge base, not an adjacent product
2. **Does it strengthen or weaken the content model?** Weakening is near-disqualifying
3. **Maintenance cost against value**
4. **Does it contradict a stated principle?** If so, what changed since that principle was written?
5. **Can it be reversed?** Irreversible changes need a higher bar
6. **Is there a smaller version** that captures most of the value?

Criterion 6 produces most accepted-with-changes outcomes.

## Outcomes

| Outcome | Meaning |
|---|---|
| **Accepted** | ADR written; implementation tracked |
| **Accepted with changes** | Proposal revised, then as above |
| **Rejected** | RFC retained with the reason. Re-proposal requires new information |
| **Deferred** | Good idea, wrong time. Records the condition that would unpark it |

Rejected RFCs stay in the repository. **The record of what we decided not to do, and why, is as
valuable as the record of what we did** — it is what stops the same proposal arriving every six
months.

## Fast track

Trivial, reversible, uncontroversial changes may skip discussion with two maintainer approvals.
Fast-tracking anything touching the schema, licensing or the quality bar is **not permitted**,
regardless of how trivial it looks. Those are the three places where a small change has
disproportionate reach.

## Numbering

Sequential, assigned at PR open. `rfcs/0001-generalised-compat-targets.md`. Never reused, even
for withdrawn RFCs.

---

*Governance section complete. Next: [Build and deploy](../07-operations/00-build-and-deploy.md).*
