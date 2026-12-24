# Briefs

Task briefs for work that spans more than one session. A brief states the constraints, the
sequence and what would make the work fail. It does **not** contain the design — that belongs to
whoever builds it.

| Brief | Status |
|---|---|
| [01 — code execution platform](01-code-execution-platform.md) | [RFC-0004](../rfcs/0004-code-execution.md) is open for discussion |

## What a brief is for

Three things, in order of value:

1. **Naming the conflict.** Most large feature requests touch a stated non-goal or an accepted
   ADR. A brief says which one, so the work starts from an RFC instead of discovering the
   contradiction at review.
2. **Carrying the constraints that are already decided** — design tokens, accessibility floors,
   performance budgets, the licence gate — so they are not re-litigated or quietly dropped.
3. **Saying what would make it fail**, concretely enough to be checked against later.

## What a brief is not

Not a design, not a plan, and not a specification. It should be possible to follow a brief and
still make every interesting decision yourself.

A brief that art-directs, picks a framework, or specifies an interface has overstepped. Delete
those parts.
