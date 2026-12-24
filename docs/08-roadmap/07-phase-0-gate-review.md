# Phase 0 gate review

**Date:** 2026-12-24. **Result: not passed.** The software is built and its checks pass, on a
developer's machine and on GitHub. Four of the 17 conditions are not met, and each needs a person or an
account an agent does not have.

The conditions are the ones in [Phase 0](01-phase-0-foundation.md#exit-gate). The
[roadmap](00-roadmap.md#tracking) asks for gate failures to be published, so this page is.

| # | Condition | State | Evidence |
|---|---|---|---|
| 1 | Six seed pages published, reference grade, verified by a person who is not the author | **Not met** | All six are drafts. See [What is missing](#what-is-missing) |
| 2 | An invalid page fails the build | Met | `tests/build` breaks a copy of the repository in two ways and checks that each build stops and names the rule. The six pages in `tooling/prototype/fixtures/invalid/` are each rejected for their own rule |
| 3 | All CI gates blocking and green | **Not met** | All gates exist and are green on GitHub, in under three minutes ([first green run](https://github.com/WEFIK-INTERNATIONAL/Dev-Wefik-Docs/actions/runs/51518202749)). `main` has no protection rule, so nothing blocks a merge |
| 4 | Search returns the right page first for each seed entity's exact name | Met | 13 lookups in `tests/e2e/search.spec.ts` |
| 5 | Symbol search resolves `=>`, `::`, `?.` | Met in part | `=>` and `?.` lead to their entities' topic, because no page documents them yet. `taxonomy/symbols.yaml` declares no entity for `::`, so search says what it is and which languages use it |
| 6 | Reference pages run 2 KB of JavaScript at most: offline support and the search opener, no framework | Met | 0.6 KB. `wefik budget` checks which scripts run, and a browser test records that no script file loads until search is opened. The condition was 0 KB until [ADR-0012](../../adr/0012-content-page-script.md), which a maintainer still has to accept |
| 7 | Performance budgets met on every seed page | Met | 11 to 16 KB of HTML. A page is about 60 KB with its font, and 140 KB if the reader also searches, of a 200 KB budget |
| 8 | Lighthouse accessibility 100 on every seed page | Met | 100 on all six, in three runs each. Performance is 99 or 100. CI repeats this for every pull request |
| 9 | axe: no serious or critical violation | Met | No violation of any severity on 16 pages in both themes, nor with the search dialog open, in the engines of Chrome, Firefox and Safari |
| 10 | Keyboard-only walkthrough | Met by script | `tests/e2e/keyboard.spec.ts`. No person has done one |
| 11 | Screen-reader walkthrough, NVDA and VoiceOver | **Not met** | Needs a person with both |
| 12 | 400% zoom reflow | Met | 16 pages at 320 CSS pixels, also with the wider text spacing of WCAG 1.4.12 |
| 13 | Contrast from the token values, both themes | Met | `tests/unit/tokens.test.ts`. Three tokens had to change, see [RFC-0003](../../rfcs/0003-corrections-from-phase-0.md), item 15 |
| 14 | Offline: seed pages and search work with the network off | Met | `tests/e2e/offline.spec.ts`, in all three engines, also for a reader whose first page is a content page |
| 15 | `/{path}.md` with canonical and verification headers | Met | Browser test, and checked once in Cloudflare's local Pages runtime |
| 16 | Rollback rehearsed, under 5 minutes | **Not met** | [Runbook](../../tooling/runbooks/rollback.md) written. Nothing is deployed, so nothing can be rolled back |
| 17 | S1 unpublish runbook written and rehearsed | Met in part | [Runbook](../../tooling/runbooks/s1-content-unpublish.md) written. Its effect is tested in CI. No person has rehearsed it |

## What is missing

In the order that unblocks the most:

1. **Name at least two people.** An ADR has to name the founding maintainers before anyone can verify
   anything ([roles](../06-governance/03-roles.md#bootstrapping--how-the-first-roles-come-to-exist)).
   Nobody may verify a page they wrote, so one person is not enough.
2. **Read four licences.** The seeds cite `ecma262`, `rfc`, `cpython` and `bcd`. Until a person signs
   those entries off in [`sources/registry.yaml`](../../sources/registry.yaml), no page citing them can
   be published.
3. **Verify six pages**, by someone who did not write them. `pnpm wefik grade --explain` lists what each
   page needs. Everything a machine can check is done, except on the cheatsheet: its items should link to
   reference pages, which Phase 0 does not allow anyone to write
   ([RFC-0003](../../rfcs/0003-corrections-from-phase-0.md), item 22).
4. **Set up Cloudflare Pages and protect `main`.** The steps are in
   [the deployment runbook](../../tooling/runbooks/failed-deployment.md#first-set-up). That allows
   conditions 3, 16 and 17 to be finished. A Vercel project connected to the repository already deploys
   `main` to a public address, which [ADR-0008](../../adr/0008-cloudflare-platform.md) does not foresee.
   Keep it or disconnect it before the first page is published.
5. **Test with NVDA in Firefox and VoiceOver in Safari.**

Two proposals are not gate conditions and still come before any content tooling, because each changes a
public schema: [RFC-0001](../../rfcs/0001-stable-identifiers.md) on stable identifiers and
[RFC-0002](../../rfcs/0002-block-level-schema.md) on what a block declares.

## Not built, and why

| Item | Reason |
|---|---|
| Chunks, and the rule that a page is only as trusted as its least certain block (`FM011`) | They wait for RFC-0001 and RFC-0002 |
| A separate deployment for each domain | The site fits in one project until about 6,600 pages. It can already be [built in parts](../../tooling/README.md#building-in-parts), and `wefik budget` fails before the limit is reached |
| Budget comparison against `main` on each pull request | The page weights are in the job summary. Comparing needs a stored result from `main`, which exists only after the first run there |
| Timeline for runtimes in compatibility tables | It needs a list of released versions, which the nightly feed brings in Phase 1. ECMAScript has one, because its editions are listed |
| Field measurements of LCP, CLS and INP | Needs readers |

---

*Back to the [Roadmap](00-roadmap.md).*
