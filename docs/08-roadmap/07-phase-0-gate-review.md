# Phase 0 gate review

**Date:** 2026-12-23. **Result: not passed.** The software is built and its checks pass on a
developer's machine. Four of the 17 conditions are not met, and each needs a person or an account an
agent does not have.

The conditions are the ones in [Phase 0](01-phase-0-foundation.md#exit-gate). The
[roadmap](00-roadmap.md#tracking) asks for gate failures to be published, so this page is.

| # | Condition | State | Evidence |
|---|---|---|---|
| 1 | Six seed pages published, reference grade, verified by a person who is not the author | **Not met** | All six are drafts. See [What is missing](#what-is-missing) |
| 2 | An invalid page fails the build | Met | `tests/build` breaks a copy of the repository twice and checks that each build stops and names the rule |
| 3 | All CI gates blocking and green | **Not met** | All gates exist and pass locally. They have not run on GitHub yet, and `main` has no protection rule, so nothing blocks a merge |
| 4 | Search returns the right page first for each seed entity's exact name | Met | 13 lookups in `tests/e2e/search.spec.ts` |
| 5 | Symbol search resolves `=>`, `::`, `?.` | Met in part | `=>` and `?.` lead to their entities' topic, because no page documents them yet. `taxonomy/symbols.yaml` declares no entity for `::`, so search says what it is and which languages use it |
| 6 | Reference pages ship 0 KB of JavaScript | Met | `wefik budget` on the built files, and a browser test that records requests |
| 7 | Performance budgets met on every seed page | Met | 9 to 11 KB of HTML and 57 to 59 KB in all, of a 200 KB budget |
| 8 | Lighthouse accessibility 100 on every seed page | Met | 100 on all six, and 100 for performance. One local run per page |
| 9 | axe: no serious or critical violation | Met | No violation of any severity on 16 pages, in both themes |
| 10 | Keyboard-only walkthrough | Met by script | `tests/e2e/keyboard.spec.ts`. No person has done one |
| 11 | Screen-reader walkthrough, NVDA and VoiceOver | **Not met** | Needs a person with both |
| 12 | 400% zoom reflow | Met | 16 pages at 320 CSS pixels, also with the wider text spacing of WCAG 1.4.12 |
| 13 | Contrast from the token values, both themes | Met | `tests/unit/tokens.test.ts`. Two tokens had to change, see [RFC-0003](../../rfcs/0003-corrections-from-phase-0.md), item 15 |
| 14 | Offline: seed pages and search work with the network off | Met | `tests/e2e/offline.spec.ts` |
| 15 | `/{path}.md` with canonical and verification headers | Met | Browser test, and checked once in Cloudflare's local Pages runtime |
| 16 | Rollback rehearsed, under 5 minutes | **Not met** | [Runbook](../../tooling/runbooks/rollback.md) written. Nothing is deployed, so nothing can be rolled back |
| 17 | S1 unpublish runbook written and rehearsed | Met in part | [Runbook](../../tooling/runbooks/s1-content-unpublish.md) written. Its effect is tested in CI. No person has rehearsed it |

## What is missing

In the order that unblocks the most:

1. **Read four licences.** The seeds cite `ecma262`, `rfc`, `cpython` and `bcd`. Until a person signs
   those entries off in [`sources/registry.yaml`](../../sources/registry.yaml), no page citing them can
   be published.
2. **Verify six pages**, by someone who did not write them. `pnpm wefik grade --explain` lists what each
   page needs. Three are also shorter than their type allows: the concept (589 of 800 words), the guide
   (387 of 500) and the tutorial (346 of 1,000).
3. **Set up Cloudflare Pages and protect `main`.** The steps are in
   [the deployment runbook](../../tooling/runbooks/failed-deployment.md#first-set-up). That allows
   conditions 3, 16 and 17 to be finished.
4. **Test with NVDA in Firefox and VoiceOver in Safari.**

## Not built, and why

| Item | Reason |
|---|---|
| Budget comparison against `main` on each pull request | The page weights are in the job summary. Comparing needs a stored result from `main`, which exists only after the first run there |
| Timeline for runtimes in compatibility tables | It needs a list of released versions, which the nightly feed brings in Phase 1. ECMAScript has one, because its editions are listed |
| Field measurements of LCP, CLS and INP | Needs readers |

---

*Back to the [Roadmap](00-roadmap.md).*
