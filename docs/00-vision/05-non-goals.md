# Non-goals and principles of restraint

A project of this scope dies from accretion, not from lack of ambition. This document exists so
that "no" has a citation. When someone proposes one of these, the answer is not a debate — it
is a link.

## The standing non-goals

Restated from [mission and scope](01-mission-and-scope.md) with the failure mode each one
guards against.

| Non-goal | Failure mode it prevents |
|---|---|
| Forum / Q&A / comments | Unbounded moderation cost; the project becomes a community platform with a docs section |
| Live code execution sandbox | Security surface, cost surface, and an engineering effort that competes directly with the corpus for attention |
| Paid tiers on core content | Gated content cannot become ground truth; citability is the whole strategy |
| Mirroring vendor or aggregator docs | Reproduces the exact problem we exist to solve, and forecloses verification |
| Every package in every registry | Unbounded scope with a maintenance liability that grows faster than the value |
| Unverified AI-generated publishing | Destroys trust faster than any other available action |
| JS-heavy SPA architecture | Breaks crawlability, offline use, and reading without JS; slows the thing readers do most |
| Reader accounts, personalisation, behavioural tracking | Changes the privacy posture and adds infrastructure that serves nobody's lookup |
| Real-time collaborative editing | Git plus review *is* the quality mechanism; removing review to gain speed removes the product |
| Certifications and courses | A different business with different incentives, which would start shaping the content |

## Principles of restraint

**P1 — Every feature must earn its maintenance cost, not just its build cost.**
Build cost is paid once by whoever is excited. Maintenance is paid forever by whoever is
left. Estimate the second one.

**P2 — Prefer removing a reader's step to adding a feature.**
The best version of most feature requests is making something unnecessary.

**P3 — If it does not survive chunking, reconsider it.**
Interactive widgets, inter-page narrative and clever layouts vanish the moment a retrieval
system reads the page. The core value must live in the text and the structure.

**P4 — No feature may weaken the schema.**
If a feature needs a field that is optional-and-usually-empty, or a special case in the content
model, it is almost certainly the wrong shape. Rejecting it is cheaper than the long tail of
exceptions it creates.

**P5 — Say no to good ideas that belong to a different project.**
Roadmaps, playgrounds, job boards, newsletters and AI chat assistants are all reasonable
products. They are not *this* product, and each would consume the attention the corpus needs.

**P6 — Volume is the last thing to scale, never the first.**
Model → provenance → verification → machine surfaces → volume. Reordering this is the
single most expensive mistake available, because volume produced against a wrong model must be
re-cut by hand.

## Things we might do later, explicitly deferred

Not rejected — parked, with the condition that would unpark them.

| Deferred | Unparks when |
|---|---|
| Translations / i18n | One locale reaches 90% tranche-1 coverage in ≥ 3 domains, and a native-speaker review process exists. See [`../02-content/07-translation-i18n.md`](../02-content/07-translation-i18n.md) |
| Official mobile app | Web + offline PWA measurably fails a real use case |
| Interactive examples | A sandboxing approach exists with bounded cost and no reader tracking |
| Community contribution at scale | Review capacity exists to absorb it without lowering the quality bar |
| Hosted search for third parties | The read API is stable, documented and running at target availability |

## How to propose an exception

Open an RFC ([`../../rfcs/0000-template.md`](../../rfcs/0000-template.md)) that states which
non-goal or principle it contradicts, what changed since this document was written, and what
the maintenance cost is in person-hours per quarter. Exceptions are possible. Silent
exceptions are not.

---

*Vision section complete. Next: [Architecture overview](../01-architecture/00-overview.md).*
