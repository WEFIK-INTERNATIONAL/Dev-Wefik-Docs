# Community

Past a few thousand reference-grade pages, community contribution is not optional — see the
verification arithmetic in [`02-cost-model.md`](02-cost-model.md). At roughly 1.5 human hours per
page, a small team tops out in the low thousands. Everything beyond that is contributors.

So the community question is not "would it be nice to have contributors". It is **"what is the
binding constraint on contribution, and are we removing it?"**

## The binding constraint is reviewer capacity, not contributor interest

This is the thing most documentation projects get wrong. They optimise onboarding, attract
contributions, and then stall with a 200-PR backlog because nobody can review at that rate.

A contribution that sits unreviewed for six weeks teaches the contributor not to come back. **An
unreviewed PR is worse than no PR**: it costs a contributor's goodwill and produces nothing.

Therefore:

| Principle | Consequence |
|---|---|
| Grow review capacity *before* recruiting contributors | Verifier and reviewer paths are documented from day one |
| Automate everything mechanically checkable | Reviewer attention spent only on judgement |
| Make the smallest useful contribution genuinely small | A verified compat row is a real contribution |
| Credit verification and review visibly | The scarce work gets the recognition |

## Contribution ladder

Designed so that each rung is genuinely useful, not a token exercise.

| Rung | Contribution | Effort | Review cost |
|---|---|---|---|
| 1 | Report an error | Minutes | Triage only |
| 2 | Fix a typo or broken link | Minutes | Trivial |
| 3 | Add or correct a compat row | 15 min | Small — one claim, one source |
| 4 | Add an example to an existing page | 30 min | Small — CI executes it |
| 5 | Verify an existing page | 30 min | Medium |
| 6 | Write a recipe or cheatsheet entry | 1 hour | Medium |
| 7 | Write a reference page | 2 hours | Full |
| 8 | Declare a universe, own a topic | Ongoing | Domain owner |

Rungs 3 and 4 are the important ones. **A single verified compat row with a pinned source is a
real contribution** — it fills a cell no competitor has, it is reviewable in two minutes, and it
is something a developer can do in a coffee break in a domain they already know.

Most projects only offer rungs 2 and 7, with nothing between a typo and a full page.

## Removing friction

| Friction | Removal |
|---|---|
| "I don't know what to work on" | `/coverage` gap list, ordered by search demand |
| "I don't know the format" | Templates per page type; `wefik new` scaffolds a valid page |
| "I don't know if it's good enough" | `wefik grade --explain` states exactly what is missing |
| "The setup is complicated" | Content-only PRs need no local build; preview deploys render them |
| "My PR will sit there" | Published review SLOs; reassignment after 14 days |
| "I don't know the rules" | CONTRIBUTING, style guide, quality bar, all linked from the PR template |

`wefik grade --explain` deserves emphasis: the difference between "rejected, not reference grade"
and "missing compat for `deno` and `bun`; add `verify=run` to example 2" is the difference between
a contributor who leaves and one who fixes it.

## What we ask of contributors

1. Read the style guide and quality bar before the first page
2. Never state a fact you have not checked against a source
3. Mark what you are unsure of rather than smoothing over it
4. Accept review feedback on the quality bar, not on preference
5. Agree to the DCO and the licence terms

Item 3 is the cultural one. A contributor who writes "I could not confirm the default value from
the spec" has done genuinely useful work. One who guesses plausibly has created a liability that
looks identical to an asset.

## What contributors can expect

1. A response within 7 days
2. Review against the written bar, not against a reviewer's taste
3. Credit in `contributors[]`, rendered and in the API, with their role
4. A written reason for any rejection
5. No surprises — the bar is published and does not move mid-review

## Recognition

- Per-page credit, by role, rendered and in the API
- A contributors page by domain and role
- Verifiers and reviewers credited **distinctly** from authors
- Domain owners named on domain landing pages

Verification is the scarce, invisible, unglamorous work. Crediting it distinctly is how it gets
done at all.

## Where discussion happens

- **Issues** — errors, content requests, bugs
- **PRs** — content and code review
- **RFCs** — proposals
- **Discussions** — questions, ideas, coordination

Deliberately **not** on the website: no comments, no forum. See the non-goals. Discussion lives
where the work lives.

## Code of conduct

[`../../CODE_OF_CONDUCT.md`](../../CODE_OF_CONDUCT.md), enforced. Technical standards are strict;
that is not a licence for how people are treated. A project whose constraint is reviewer capacity
cannot afford to drive away reviewers.

## Anti-patterns

| Anti-pattern | Why it fails |
|---|---|
| Hacktoberfest-style volume drives | Generates review load, not value |
| Lowering the bar to increase contribution | Destroys the thing contributors are helping build |
| "Good first issue" labels on genuinely hard work | Wastes a newcomer's first experience |
| Unbounded scope for new contributors | Sets them up to fail |
| Recruiting contributors before reviewers | Produces the backlog that kills the project |

---

*Operations section complete. Next: [Roadmap](../08-roadmap/00-roadmap.md).*
