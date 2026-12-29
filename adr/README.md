# Architecture Decision Records

An ADR records a decision that is now **binding**. If you make an architectural choice and do not
record it, the next person will re-litigate it and may reverse it without knowing what it cost.

## Index

| ADR | Decision | Status |
|---|---|---|
| [0001](0001-astro-as-site-framework.md) | Astro as the site framework | accepted |
| [0002](0002-mdx-as-authoring-format.md) | MDX as the authoring format | accepted |
| [0003](0003-git-as-source-of-truth.md) | Git as the source of truth | accepted |
| [0004](0004-static-first-rendering.md) | Static-first rendering, zero JS on reference pages | accepted |
| [0005](0005-two-tier-search.md) | Two-tier search | accepted |
| [0006](0006-generalised-compat-model.md) | Generalised compatibility model | accepted |
| [0007](0007-deterministic-chunking.md) | Deterministic chunking with block-level hashing | accepted |
| [0008](0008-cloudflare-platform.md) | Cloudflare as the hosting platform | accepted |
| [0009](0009-visual-identity.md) | A wordmark-led identity, with a glyph where a wordmark cannot go | superseded by 0013 |
| [0010](0010-one-validation-engine.md) | One validation engine, and YAML bodies converted before MDX | proposed |
| [0011](0011-network-first-pages.md) | Pages come from the network first, and the service worker carries the theme | proposed |
| [0012](0012-content-page-script.md) | A content page may run one script of 2 KB, for offline support and search (until 2027-06-30) | proposed |
| [0013](0013-visual-identity-v2.md) | A symbol mark, a typeset wordmark, colour, and identity generated from the corpus | proposed |
| [0014](0014-progressive-offline-search.md) | Progressive offline search: precache the runtime, cache the index as it is used | accepted |
| [0015](0015-draft-may-defer-its-example.md) | A draft may defer its example (BK010 tracked gap); the content model must not force fabrication | accepted |
| [0016](0016-machine-verified-facts.md) | A machine verification tier for imported/executed facts (re-checked in CI), so facts-only pages can publish | proposed |
| [0017](0017-citation-is-not-reproduction.md) | Citation is not reproduction; a cited authority (Mode A) needs no licence clearance | proposed |
| [0018](0018-vercel-hosting.md) | Vercel for hosting, one deployment tier, and header rules that do not grow with the corpus | proposed |
| [0020](0020-empty-categories-left-out-of-the-build.md) | An empty category page is left out of the production build, not shipped as a shell | proposed |
| [0021](0021-compat-is-a-deferrable-dimension.md) | Compatibility is a deferrable dimension of the machine tier | proposed |

## When an ADR is required

- Any change to `schemas/*.json`
- Any change to the domain list
- Any taxonomy rename
- Framework, hosting or platform changes
- Licensing policy changes
- Adding a page type or block type
- Performance budget exceptions (**with an expiry date**)

See [`../docs/06-governance/00-governance-model.md`](../docs/06-governance/00-governance-model.md).

## Writing one

Copy [`0000-template.md`](0000-template.md). Keep it short — an ADR is a record, not a design
document.

Two sections that are usually skipped and should not be:

- **Negative consequences.** An ADR with none has not been thought through. Every real decision
  trades something away, and the next person needs to know what.
- **Trigger for revisiting.** A concrete, measurable condition — a number, an event, a threshold.
  Not "if it becomes a problem".

## Superseding

Never edit an accepted ADR's decision. Write a new one, set the old one's status to
`superseded by ADR-NNNN`, and explain in the new ADR what changed. The record of what we believed,
and when, is the point.
