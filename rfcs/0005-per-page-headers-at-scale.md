# RFC-0005: Per-page headers past the 100-rule ceiling

- **Status:** draft
- **Author:** wefik-planning
- **Opened:** 2026-12-28
- **Discussion closes:** 2027-01-04 (7 days after opening)
- **Resulting ADR:** would amend [`adr/0004-static-first-rendering.md`](../adr/0004-static-first-rendering.md) and [`adr/0008-cloudflare-platform.md`](../adr/0008-cloudflare-platform.md) if accepted

## Summary

The build writes one `_headers` rule per content page. Cloudflare Pages applies at most 100 rules,
and `src/integration.ts` enforces that with `MAX_HEADER_RULES = 100`. The corpus has now reached the
ceiling. This RFC proposes moving the per-page headers (the `.md` twin's `Content-Type`, the canonical
`Link`, and the `X-Wefik-*` metadata) out of the static `_headers` file and into a Cloudflare Pages
Function that sets them at request time from a build-generated manifest — removing the per-page-rule
cap on how many pages the site can serve.

## Motivation

A concrete, reproducible failure, not a nice-to-have:

- `pnpm build:preview` now throws: `_headers needs 134 rules, and Cloudflare Pages applies 100`
  (`src/integration.ts:129`).
- The ceiling was predicted in the code itself: `src/integration.ts:109` —
  *"one rule per page fits Cloudflare's 100-rule limit until about 95 pages. After that, set these
  headers in a Pages Function."* We are at that point.
- Counts today: the **production** build (published pages only) emits **61** rules — under the cap. The
  **preview** build (drafts included, `src/integration.ts:82`) needs **134**. So the deploy is not
  broken yet; the drafts-inclusive preview is.
- The per-page rules carry genuinely per-page values and cannot be collapsed into one wildcard rule:
  `Link: <…>; rel=canonical`, `X-Wefik-Schema-Version`, `X-Wefik-Confidence`, and (when set)
  `X-Wefik-Last-Verified`.
- The limit is real and hard: raising `MAX_HEADER_RULES` does not help, because Cloudflare silently
  ignores rules past 100 — it would break the deploy's headers rather than fix anything. Once more than
  ~95 pages are **published**, the production `_headers` crosses the cap too.

## Proposal

1. Keep the three site-wide rules in the static `_headers`: `/*` (security headers), `/_astro/*`
   (immutable cache), `/sw.js` (no-cache).
2. Stop writing per-page rules into `_headers`.
3. Emit, at build time, a small manifest (`url` → `{ schema_version, confidence, last_verified }`)
   bundled with the deploy.
4. Add a Cloudflare Pages Function matching the per-page `.md` metadata routes that reads the manifest
   and sets `Content-Type: text/markdown`, the canonical `Link`, and the `X-Wefik-*` headers at request
   time.
5. In `src/integration.ts`, generate the manifest instead of the per-page rules, and drop the
   `MAX_HEADER_RULES` throw for per-page rules (keep a guard on the three fixed rules).

The HTML pages already carry schema version, confidence, and verification date in-page, so the function
serves the `.md` twins only, where the metadata must travel as headers.

## Principles and non-goals this touches

**Required, and this one is uncomfortable, so it comes first:**

- **P6 — "Volume is the last thing to scale, never the first"**
  ([`docs/00-vision/05-non-goals.md`](../docs/00-vision/05-non-goals.md)). The 100-rule ceiling is, in
  effect, the architecture enforcing P6: it stops the page count from running ahead of the rest of the
  system. Today the corpus is ~96 **unverified** drafts and ~61 published pages, and **zero** of the
  recent reference drafts have cleared the verification and licence gates. Raising the volume ceiling to
  admit *more unverified drafts* would be the exact P6 mistake. This RFC should not be implemented to
  make room for more drafting. It is worth doing only when the **published** corpus genuinely approaches
  ~95 pages — i.e. once verification is flowing (see
  [`docs/06-governance/05-verification-queue.md`](../docs/06-governance/05-verification-queue.md)).
- **[`adr/0004-static-first-rendering.md`](../adr/0004-static-first-rendering.md)** — a Pages Function is
  edge compute, a departure from a purely static deploy. It is a minimal one (headers on low-traffic
  `.md` twins, no HTML rendering), but it is a departure and must be named.
- **P1 — "Every feature must earn its maintenance cost"** — a Pages Function is ongoing surface to keep
  working against Cloudflare runtime changes; see below.
- **Not breached:** the "JS-heavy SPA architecture" non-goal. The function is server-side; HTML pages
  stay static, crawlable, and readable without JavaScript.

## Maintenance cost

**Person-hours per quarter, ongoing:**

| Activity | Hours/quarter |
|---|---|
| Keep the Pages Function working across Cloudflare runtime changes; test it | 1.5 |
| Maintain manifest generation in the build integration | 0.5 |
| **Total** | **2** |

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Do nothing (for now)** | Genuinely viable, and arguably correct per P6: production is at 61 rules, well under the cap. The *deploy* is not broken; only the drafts-inclusive preview is. Verify and publish existing drafts rather than make room for more. The real fix can wait until published pages approach ~95. |
| Raise `MAX_HEADER_RULES` | Not a fix. Cloudflare still applies only 100 rules and drops the rest, so this would silently break headers on the deployed site. |
| Drop the `X-Wefik-*` per-page headers | Removes a machine-readable surface that the content model treats as part of the product. Weakens the "machine-readable knowledge base" goal to dodge a limit. |
| Serve the metadata only in-page, never as headers | The `.md` twins exist precisely to carry machine-readable metadata without HTML; dropping their headers undercuts that. |

## Is there a smaller version?

Yes, and it may be the right **immediate** step, separate from the Pages Function:

**Count only the pages that actually deploy when enforcing the cap.** `headerRules` is given every page
in preview (drafts included), but a draft's `_headers` rule never reaches Cloudflare — only the
production build's rules do. Checking `MAX_HEADER_RULES` against the *published* page set (what the
deploy emits) would stop `build:preview` from failing on drafts it will never ship, while still catching
the real limit when the **published** corpus nears 95. This unblocks the preview build today, keeps the
true ceiling intact (honouring P6), and defers the Pages Function until it is actually needed. It is a
few lines in `src/integration.ts` and changes build-gate behaviour, so it belongs in this RFC's decision,
not a silent edit.

## Migration

URLs are unchanged. The `.md` metadata twins keep serving the same headers, now set by the function
rather than the static file. HTML pages are unaffected. A mirror deployed without the function loses the
`X-Wefik-*` headers on the `.md` twins but keeps all in-page metadata; the static `_headers` still
carries the security and cache rules.

## Open questions

- Do Cloudflare Pages Functions' limits and pricing suit the `.md`-twin request volume? (These are
  low-traffic machine-facing routes, so expected to be negligible — needs confirming.)
- Should the manifest be one JSON blob or sharded? At ~1 KB per 20 pages a single blob is fine well past
  1,000 pages.
- Is the "count published pages only" smaller version enough on its own for the next year, with the
  Pages Function deferred until the published corpus approaches ~95?
- Does an accepted version warrant its own ADR amending ADR-0004 and ADR-0008, rather than amendments in
  place?

## Update — 2026-12-28

The owner accepted the **smaller version**. Implemented: the `MAX_HEADER_RULES` check in
`src/integration.ts` now counts only the pages that deploy (published), so drafts no longer trip it and
`build:preview` passes again; a unit test in `tests/unit/gates.test.ts` pins the behaviour. The real cap
is unchanged and still fires once the **published** corpus exceeds ~95 pages. The Pages Function (the
full proposal above) remains **deferred** until then; the rest of this RFC stays open for that decision.
