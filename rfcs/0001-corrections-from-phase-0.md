# RFC-0001: Corrections to the plan found while building Phase 0

- **Status:** draft
- **Author:** drafted by an AI agent, for the maintainers
- **Opened:** 2026-12-23
- **Discussion closes:** 2026-12-30
- **Resulting ADR:** one per accepted item that needs it

## Summary

The plan was written before anything was built, and building it showed 17 places where it contradicts
itself or cannot work as written. Each entry below says what conflicts, what the code does for now, and
what a maintainer has to decide. Every interim choice takes the stricter side.

## Motivation

`START-HERE.md` asks for exactly this: write down what contradicts the plan, and do not diverge quietly.
Item 1 blocks the Phase 0 gate. Items 2 to 4 are free to change today, and expensive once pages are
published, because they are part of public addresses or of the schema.

## Proposal

### Decide before the first page is published

| # | Conflict | What Phase 0 does | Proposed decision |
|---|---|---|---|
| 1 | The Phase 0 gate needs six published pages. A published page may only cite sources whose licence a person has verified. `sources/registry.yaml` schedules that review for Phase 1 | Keeps the seeds as drafts | Verify the four licences the seeds cite (`ecma262`, `rfc`, `cpython`, `bcd`) in Phase 0. The rest of the registry stays in Phase 1 |
| 2 | URLs reserve `/{locale}/{domain}/`. The domain `cs` is also the language code for Czech, so `/cs/` would mean two things | Uses `/cs/` for computer science | Rename the domain, for example to `computing`, while it has no pages |
| 3 | The page type is not in the URL, so a reference and a concept with the same slug get the same address. No rule forbids it | Rejects it as `UR001` | Adopt the rule in the frontmatter spec as `FM017` |
| 4 | `verified_against` entries must match `^[a-z0-9.-]+@[A-Za-z0-9.+_-]+$`. The versions of the `http-spec` target are written `HTTP/1.1`, and the slash does not match. Pages about HTTP cannot say what they were verified against | Also accepts a source id, as the spec's own example `ecma262@15` does | Write the target's versions as `1.0`, `1.1`, `2`, `3` |

### Rules that contradict each other

| # | Conflict | What Phase 0 does | Proposed decision |
|---|---|---|---|
| 5 | Reference pages ship 0 KB of JavaScript (gate, budget, ADR-0004). The component inventory gives them a copy button, a scroll-following table of contents, a theme switch and a search dialog, all scripted | No script on content pages, except copy buttons on tutorials. The contents list follows the scroll in CSS. The theme goes through the service worker ([ADR-0010](../adr/0010-network-first-pages.md)). The header search box submits a form, and the dialog exists on the home and index pages | Confirm that 0 KB wins, and correct the inventory |
| 6 | Visited pages are cache-first. S1 content must be gone within an hour | Network first ([ADR-0010](../adr/0010-network-first-pages.md)) | Accept the ADR and correct `08-offline-and-pwa.md` |
| 7 | `START-HERE.md` R2 ships drafts with a banner. The data model says drafts are not visible | Drafts appear in preview builds only, with a banner. Production leaves them out | Correct R2 |
| 8 | A licence violation is unpublished with `status: archived`. The data model keeps archived pages readable | The S1 runbook uses `status: draft` | Correct `01-license-compliance.md` |
| 9 | `FM013` applies "where contributors > 1", which would let a lone author verify their own page. The quality bar forbids it | Never lets the only author verify | Drop the exception |
| 10 | `CV005` asks for a source on rows with `flags` or `prefix`. The text above it also names `partial` and `until`. `page.schema.json` checks neither | Requires a source for all four, in the validator | Say so in the rule. Adding it to the schema tightens it, which is a major version, so leave it in the validator |
| 11 | Tutorials require a `checkpoint` block. The closed block list and `chunk.schema.json` have no such block | Treats `<Checkpoint>` as part of the surrounding prose | Decide whether it is a block before Phase 2 builds chunks |
| 12 | The type scale names JetBrains Mono. The performance budget rejects web fonts for code | Loads no font for code. Readers who have JetBrains Mono see it | Keep, and note it in the token spec |
| 13 | The inventory puts four components and three layouts the seed pages use in Phase 1. The offline app and the `.md` pages are gate conditions but not deliverables. `<Performance>` is missing from the deliverables | Builds all of them | Correct both lists |

### Things that cannot work as written

| # | Problem | What Phase 0 does | Proposed decision |
|---|---|---|---|
| 14 | The licence workflow failed on every run since the first commit. It asked for attribution text on sources whose terms nobody has read, and the registry docs say not to guess that text | Asks for it when a licence is signed off. Until then no published page can cite the source | Confirm |
| 15 | `--color-text-subtle` reached 3.4:1 at best on light surfaces, below the 4.5:1 that text needs. `--color-text-inverse` had no dark value | Changed both, and `--color-compat-unknown`, in the spec and the stylesheet | Review as a design change |
| 16 | Firefox versions are declared as whole numbers, and so are Internet Explorer's. browser-compat-data contains Firefox 1.5, 3.5 and 3.6, and Internet Explorer 5.5 | Leaves the targets alone. No page needs those versions yet | Declare both `numeric-dotted` before the Phase 1 import |
| 17 | "No account needed to report an error" cannot be true of GitHub issues | Links to the pre-filled issue form | Correct the promise, or add a way to report without an account |

## Principles and non-goals this touches

- **Never silently change the frontmatter contract (R3).** No schema file changed. Items 3, 4 and 10
  propose changes to it or to its rules.
- **Zero JavaScript on reference pages.** Item 5 strengthens it.
- **No gate may be weakened to make a build pass.** Item 14 changes when a gate applies. It was red for
  every contributor whatever they did, and the case it exists for, a published page that owes
  attribution and shows none, still fails with `FM016`.

## Maintenance cost

| Activity | Hours/quarter |
|---|---|
| Items 1 to 17, once decided | 0 |
| Yearly licence re-check of the four sources in item 1 | 1 |

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Do nothing** | Item 1 keeps the Phase 0 gate shut, and items 2 to 4 get more expensive with every published page |
| One RFC per item | Seventeen discussions, most of them a one-line correction |
| Correct the documents directly | Done where the schema settles it: the compat table in the frontmatter spec and the source types in the data model. The rest are choices for a maintainer |

## Is there a smaller version?

Yes. Decide items 1 to 4 now, and let the interim choices for the others stand.

## Migration

None. No page is published, so no address, API or mirror depends on any of this yet.

## Open questions

- Who reviews the four licences, and who verifies the six pages? An agent may do neither.
- Item 2: which name should the domain get?
