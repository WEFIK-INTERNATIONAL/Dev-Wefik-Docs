# Component inventory

Every component the site needs, with its purpose, interactivity and budget. Built in Phase 0
unless marked otherwise.

**Rule:** a component ships with zero JavaScript unless interactivity is unavoidable. The column
is there to make adding JS a visible decision.

## Content components (used inside MDX)

| Component | Purpose | JS | Phase |
|---|---|---|---|
| `<Signature>` | Formal signature, language-aware formatting | — | 0 |
| `<Params>` | Parameter table: name, type, required, default, description | — | 0 |
| `<Returns>` | Return type and meaning | — | 0 |
| `<Errors>` | Error conditions and exception types | — | 0 |
| `<Compat>` | Support matrix, category-aware rendering | optional filter | 0 |
| `<Example>` | Code + explanation + output + verify badge | copy button | 0 |
| `<Caveat>` | Gotcha callout | — | 0 |
| `<Security>` | Security callout, visually distinct | — | 0 |
| `<Performance>` | Performance characteristic, complexity | — | 0 |
| `<Migration>` | How to move off/onto this | — | 1 |
| `<Steps>` | Ordered procedure with verifiable outcomes | — | 0 |
| `<Checkpoint>` | Tutorial checkpoint: expected state | — | 1 |
| `<Comparison>` | Side-by-side table | — | 1 |
| `<SyntaxCard>` | Cheatsheet density card | — | 1 |
| `<Diagram>` | Build-time SVG with text description | — | 1 |
| `<EntityLink>` | Link to an entity, with availability badge | — | 0 |
| `<VersionNote>` | Inline "since X" marker | — | 0 |
| `<Tabs>` | Multi-language variants | yes (minimal) | 1 |

`<Compat>` and `<Example>` are the two that carry the most product value, and the two most likely
to be under-specified. Both are built against the seed pages in `content/` as fixtures before any
bulk content exists.

## Page chrome

| Component | Purpose | JS | Phase |
|---|---|---|---|
| `Header` | Logo, search trigger, target lens, theme toggle | yes | 0 |
| `SearchDialog` | Tier 1 search, keyboard-driven | yes | 0 |
| `TopicNav` | Topic tree, current-path aware | — (CSS disclosure) | 0 |
| `OnPageToc` | Headings, scroll-spy | yes (minimal) | 0 |
| `Breadcrumb` | Domain → topic → page | — | 0 |
| `Footer` | Licence, attribution, links | — | 0 |
| `SkipLink` | Keyboard skip to content | — | 0 |
| `ThemeToggle` | Light/dark/system | yes | 0 |
| `TargetLens` | Set your environment; filters the site | yes | 1 |

## Metadata and trust components

The components that make the trust model visible. Under-building these undermines D1 and D6.

| Component | Purpose | JS | Phase |
|---|---|---|---|
| `VerificationBadge` | `last_verified` + `verified_against` + confidence | — | 0 |
| `StalenessBanner` | Shown when past the domain staleness threshold | — | 0 |
| `ConfidenceBadge` | Per-block confidence marker | — | 0 |
| `SourcesList` | Rendered citations with pinned refs | — | 0 |
| `LifecycleBanner` | legacy / historical / experimental framing | — | 0 |
| `Contributors` | Authors, reviewers, verifiers | — | 0 |
| `CoverageIndicator` | Topic coverage on domain/topic pages | — | 1 |
| `CorrectionLink` | "Found an error?" → pre-filled issue | — | 0 |

`VerificationBadge` is the single most important visual element on the site. It is the rendered
form of the project's entire argument, it appears on every page, and it must be unmissable
without competing with the answer for the top of the page.

## Utility components

| Component | Purpose | JS | Phase |
|---|---|---|---|
| `CodeBlock` | Shiki-highlighted, filename, line highlight, copy | copy only | 0 |
| `Table` | Responsive, real headers, horizontal scroll | — | 0 |
| `Callout` | Base for Caveat/Security/Performance/Note | — | 0 |
| `Badge` | Small status marker | — | 0 |
| `Prose` | Typographic wrapper for MDX body | — | 0 |
| `ExternalLink` | Marked, with host shown | — | 0 |
| `Pagination` | Prev/next within a topic | — | 1 |

## Page layouts

One per type, plus index layouts.

| Layout | Phase |
|---|---|
| `ReferenceLayout` | 0 |
| `ConceptLayout` | 0 |
| `GuideLayout` | 0 |
| `TutorialLayout` | 1 |
| `RecipeLayout` | 1 |
| `CheatsheetLayout` | 1 |
| `DomainIndexLayout` | 0 |
| `TopicIndexLayout` | 0 |
| `SearchLayout` | 0 |
| `CoverageLayout` | 1 |

## Component standards

Every component:

1. **Works without JavaScript**, or degrades to a usable static state
2. **Is keyboard-operable**, with a visible focus indicator
3. **Uses only tokens** — no hard-coded values
4. **Works in both themes**
5. **Has a seed-page fixture** exercised in CI
6. **Has an accessibility test** (axe) where it has any interactive behaviour
7. **Declares its JS budget** in its source header, checked against the page budget
8. **Renders sensibly in print** for content components

Standard 5 is what keeps the inventory honest: a component without a fixture is untested, and an
untested component in a corpus of 100k pages breaks silently on thousands of them at once.

## Interaction budget

| Surface | JS ceiling |
|---|---|
| Reference page | **≤ 2 KB**, for offline support and the search opener only ([ADR-0012](../../adr/0012-content-page-script.md)) |
| Concept page | ≤ 2 KB, the same script |
| Guide page | ≤ 2 KB, the same script |
| Tutorial page | ≤ 15 KB |
| Cheatsheet | ≤ 10 KB |
| Search page | ≤ 35 KB |
| Any page, copy buttons | ≤ 1 KB, inline, no framework |

Copy buttons are inline vanilla JS rather than a Preact island precisely because a framework
runtime to support a two-line clipboard call would consume the entire budget of the most-visited
page type.

## Explicitly not built

| Not building | Why |
|---|---|
| Comment threads | Non-goal |
| Live code editor | Non-goal |
| Rating widgets | Collects behaviour; invites gaming |
| Social share buttons | Third-party scripts, tracking |
| Related-content carousel | `related[]` renders as a list, which is better |
| Chat assistant | We provide the corpus; others build assistants on it |
| Notification bell | Nothing to notify a reader about |

---

*Next: [Information architecture](03-information-architecture.md).*
