# RFC-0003: Corrections to the plan found while building Phase 0

- **Status:** draft
- **Author:** drafted by an AI agent, for the maintainers
- **Opened:** 2026-12-23
- **Discussion closes:** 2026-12-30
- **Resulting ADR:** one per accepted item that needs it

## Summary

The plan was written before anything was built, and building it showed 23 places where it contradicts
itself, cannot work as written or leaves something out. Each entry below says what conflicts, what the
code does for now, and what a maintainer has to decide. Every interim choice takes the stricter side.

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
| 5 | Reference pages ship 0 KB of JavaScript (gate, budget, ADR-0004). The offline app needs a script to start it, and the component inventory gives reference pages a copy button, a scroll-following table of contents, a theme switch and a search dialog, all scripted | One inline script of 602 bytes, for offline support and the search opener ([ADR-0012](../adr/0012-content-page-script.md)). The contents list follows the scroll in CSS. The theme goes through the service worker ([ADR-0011](../adr/0011-network-first-pages.md)). Copy buttons are on tutorials only | Accept ADR-0012. Then either add copy buttons to its list or take them out of the inventory |
| 6 | Visited pages are cache-first. S1 content must be gone within an hour | Network first ([ADR-0011](../adr/0011-network-first-pages.md)) | Accept the ADR and correct `08-offline-and-pwa.md` |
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
| 14 | The style gate's opt-out is written `<!-- allow:word -->`. MDX has no HTML comments, so a page that uses it does not build | Turns it into `{/* allow:word */}` before the page is parsed, and accepts both | Document the second form, and drop the first |
| 15 | `--color-text-subtle` reached 3.4:1 at best on light surfaces, below the 4.5:1 that text needs. `--color-text-inverse` had no dark value | Changed both, and `--color-compat-unknown`, in the spec and the stylesheet | Review as a design change |
| 16 | Firefox versions are declared as whole numbers, and so are Internet Explorer's. browser-compat-data contains Firefox 1.5, 3.5 and 3.6, and Internet Explorer 5.5 | Leaves the targets alone. No page needs those versions yet | Declare both `numeric-dotted` before the Phase 1 import |
| 17 | "No account needed to report an error" cannot be true of GitHub issues | Links to the pre-filled issue form | Correct the promise, or add a way to report without an account |
| 18 | `page.schema.json` now accepts operators such as `=>` in an entity id. `entity.schema.json` still has the old pattern, so an operator can be cited but not declared | Leaves the schema alone. No entity file exists yet | Give both the same pattern. It accepts more than before, so nothing that is valid today breaks |
| 19 | Page addresses in the API start with the page type: `/api/v1/pages/{type}/{domain}/…`. Each domain gets its own Worker, and [a route pattern](https://developers.cloudflare.com/workers/configuration/routing/routes/) can only end in a wildcard, so Cloudflare cannot send these addresses to the right one | Nothing. The API is Phase 2 | Put the domain first, or serve the JSON next to the page as `.md` already is. Decide before the API ships, because its addresses are public |
| 20 | Each `.md` page carries its verification state in response headers. Cloudflare applies at most [100 header rules](https://developers.cloudflare.com/workers/static-assets/headers/) to a project, and one rule per page uses them up at about 95 pages | One rule per page. The build stops at the limit and says why | In Phase 1, send `.md` requests through a small Worker that reads the frontmatter, or keep the state in the file only |
| 21 | The offline app keeps the whole search index on the reader's device. The index is about 5 KB a page, so that is more than 10 MB at 2,000 pages and 250 MB at 50,000 | Saves all of it, 33 KB today. `wefik budget` stops the build when the offline copy reaches 500 KB, near 60 pages | Save index files as they are used, and tell the reader that offline search covers only those. Offer a whole domain with its bundle, in Phase 2 |
| 22 | The Phase 0 gate wants all six seeds at reference grade. A cheatsheet reaches it when every item links to its reference page, and Phase 0 allows no page beyond the six | Lists the missing links in `wefik grade --explain` | Accept a link to the topic until the reference page exists |

### A cost the plan does not state

| # | What is missing | What Phase 0 does | Proposed decision |
|---|---|---|---|
| 23 | The [cost model](../docs/07-operations/02-cost-model.md) calls 150 person-years "the single most important number in the plan". That is the cost of verifying 150,000 pages once. The same document puts re-verification at 15 to 25 full-time people for 50,000 pages. At the same rate, 150,000 pages take 45 to 75 people every year, for as long as the corpus exists. The document never says so | Leaves the number alone, because it is a question of ambition and not a mistake to correct | State both numbers side by side, and set the page target from the number of people who can verify |

## Principles and non-goals this touches

- **Never silently change the frontmatter contract (R3).** No schema file changed. Items 3, 4, 10 and 18
  propose changes to it or to its rules.
- **Zero JavaScript on reference pages.** Item 5 gives up the zero and keeps a named list of 602 bytes.
  ADR-0012 carries that decision, with an expiry date.
- **No gate may be weakened to make a build pass.** None is. Item 5 replaces a number with a list that the
  build checks.

## Maintenance cost

| Activity | Hours/quarter |
|---|---|
| Items 1 to 23, once decided | 0 |
| Yearly licence re-check of the four sources in item 1 | 1 |

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Do nothing** | Item 1 keeps the Phase 0 gate shut, and items 2 to 4 get more expensive with every published page |
| One RFC per item | Twenty-three discussions, most of them a one-line correction |
| Correct the documents directly | Done where the schema settles it: the compat table in the frontmatter spec and the source types in the data model. The rest are choices for a maintainer |

## Is there a smaller version?

Yes. Decide items 1 to 4 now, and let the interim choices for the others stand.

## Migration

None. No page is published, so no address, API or mirror depends on any of this yet.

## Open questions

- Who reviews the four licences, and who verifies the six pages? An agent may do neither, and nobody may
  verify a page they wrote, so Phase 0 needs at least two people.
- Item 2: which name should the domain get?
- Item 23: is a standing load of 45 to 75 people a year the intention?
