# RFC-0000: Title

- **Status:** draft | discussion | accepted | rejected | deferred
- **Author:** handle
- **Opened:** YYYY-MM-DD
- **Discussion closes:** YYYY-MM-DD (minimum 7 days after opening)
- **Resulting ADR:** adr/NNNN-slug.md (if accepted)

## Summary

One paragraph. What is being proposed.

## Motivation

What problem does this solve, **with evidence**? Search data, reader reports, a concrete failure, a
measured cost. "It would be nice" is not motivation.

## Proposal

Specific enough to implement. Include the schema change, the new field, the endpoint shape — not
the idea of one.

## Principles and non-goals this touches

**Required.** Name, with links, every principle or non-goal in
[`docs/00-vision/05-non-goals.md`](../docs/00-vision/05-non-goals.md) or elsewhere that this
proposal contradicts or strains, and state what has changed since that position was written.

Naming this is uncomfortable, which is why it is required. An RFC that quietly contradicts a
non-goal without mentioning it is how a scope boundary erodes — one reasonable-looking exception at
a time.

## Maintenance cost

**Required, as a number: person-hours per quarter, ongoing.**

| Activity | Hours/quarter |
|---|---|
| | |

Build cost is paid once by whoever is excited about the idea. Maintenance is paid forever by
whoever is still around. Most rejected RFCs are rejected here, and the estimate frequently changes
the author's own mind.

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Do nothing** | |

"Do nothing" is listed first because it is almost always a genuine option.

## Is there a smaller version?

What is the least this could be and still capture most of the value? This question produces most
accepted-with-changes outcomes.

## Migration

What happens to existing content, existing URLs, existing API consumers and existing mirrors?

## Open questions

Things the author does not know. Listing them honestly is better than resolving them by assertion.
