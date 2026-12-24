# ADR-0013: A symbol mark, a typeset wordmark, colour, and identity generated from the corpus

- **Status:** proposed. **Supersedes [ADR-0009](0009-visual-identity.md).**
- **Date:** 2026-12-24
- **Deciders:** maintainers. The owner judged the ADR-0009 identity not good enough and set the direction;
  an AI agent explored the marks, built the system and drafted this record, and may propose but not decide.

## Context

[ADR-0009](0009-visual-identity.md) chose a wordmark and ruled out a symbol logo. The owner's verdict on the
result: the glyph was a solid W that carried no idea; there was no colour anywhere; the wordmark's weight was
inverted, so the descriptor shouted and the parent brand whispered; and the Open Graph card — the single
most-shared surface — was one static image, 40% empty, identical for every page.

Interactive examples are a non-goal; the identity is not. The owner overrides ADR-0009's "wordmark, not a
symbol logo" and its "no colour in the mark" rule. [docs/04-design/05-brand.md](../docs/04-design/05-brand.md)
is amended in the same pull request, as the brand rules require.

## Decision

> The identity is an instrument, not decoration. Every memorable surface is a readout of the corpus's own
> data — verification state, real coverage, currency — which no competitor can copy without a verified corpus.

1. **A symbol mark, the coverage quad.** Four cells of a declared universe: three documented, one still open.
   The idea, in one sentence: *measured coverage, with the gap shown.* It is the brand's distinguishing habit
   ("we say what we do not know") made geometric, and it is the same primitive as the confidence and coverage
   instruments below. It is one ink, and survives 16px, greyscale and a square or circular crop.
2. **A typeset wordmark.** "**WEFIK** Dev Docs" is set in the Inter the site already ships — WEFIK at 700,
   "Dev Docs" at 500. Weight tells the two apart, and WEFIK leads. This replaces the hand-drawn wordmark; no
   font is added. Image contexts (the social card) render the same text with resvg.
3. **Colour enters the identity,** on the surfaces that can be remarkable: the OG cards, the coverage page, the
   per-domain accents and the confidence states. The reading column is unchanged — brand colour there is still
   only links, focus and the active state. Every colour comes from a token.
4. **Dynamic Open Graph cards,** generated per page at build time (`tooling/src/og.ts`, `src/pages/og/`). Each
   card states the page title, its place in the taxonomy, `last_verified`, the confidence state and the targets
   it covers. They are drawn as SVG and rasterised with `@resvg/resvg-js` — no browser, so the plain build
   generates them, and it scales past a headless-browser approach.
5. **A confidence and currency visual language.** The cell reads as an instrument: full = verified, half =
   inferred, outline = unverified. A currency meter empties as a page ages toward its re-check. Both read in
   greyscale (fill and length) with a word beside them; colour only reinforces. On the page, the card, and the
   coverage map.
6. **The coverage page is the signature.** Every declared entity is a cell — filled where a reference-grade
   page documents it, an outline where the gap is open — over real denominators from the entity universes.
7. **Per-domain identity derived from the taxonomy.** A domain's hue is computed from its position in
   `taxonomy/topics.yaml`, so a new domain gets one automatically. A page selects it with a `data-domain`
   attribute; the hue-per-domain rules are generated from the taxonomy into a hashed inline `<style>`, because
   the content-security policy forbids inline `style` attributes. It is never the sole carrier: the domain
   name is always beside it.

## What it was checked against

- The mark was explored across about twenty candidates in three rounds, rendered at 128/32/16px, greyscale and
  square, before converging. The alternatives are below.
- Rendered in Chromium and resvg, in both themes, at the sizes the mark must survive.

## Measured

| Test | Result |
|---|---|
| Mark at 16px | The quad reads as three filled cells and one open, as SVG and as PNG, on light, grey and dark |
| Maskable safe area | At 52% of the tile the whole mark stays inside the launcher's circle |
| OG cards | Generated from real page data in the plain `pnpm build`, Inter from the shipped woff2, both states honest |
| Read-path JavaScript | None added. The cards are images, the instruments are CSS, the coverage page is static. [ADR-0004](0004-static-first-rendering.md) and [ADR-0012](0012-content-page-script.md) hold |
| Contrast | The token pairs are unchanged and still pass the AAA/AA gate. New accents are reinforcement, never the sole carrier |
| Payload budget | Still within budget; the per-domain accent adds a small hashed style to each page |

## Consequences

### Positive
- The mark carries an idea only this project can own, and it is the same language as the confidence and coverage system.
- Every shared link is a proof of rigour instead of a blank logo; an unverified page says so on its card.
- One coherent system across mark, card, page and coverage, in both themes.

### Negative
- A new build dependency, `@resvg/resvg-js` (MPL-2.0 — permitted, as Pyodide's MPL build is). It ships a native binary.
- The per-domain accent is one recipe token (`--domain-accent`) over a `--domain-h` angle; the angle per domain
  is generated from the taxonomy, not listed colour-by-colour in the token file. A fixed set would contradict
  "derived from the taxonomy", which is the point.
- **No self-hosted monospace was added.** The brief asked for a deliberate monospace; a shipped font is a
  per-page payload cost against a hard budget, and the project deliberately uses the reader's own mono. Code now
  asks for an unambiguous zero and no ligatures through font features, which is free; a self-hosted mono is
  deferred to the open question below.

### Neutral
- The icon PNGs are regenerated from the glyph by `assets/brand/render.ts`, now with resvg instead of a browser.

## Alternatives considered

| Alternative | Why not |
|---|---|
| Keep a W that carries an idea (sliced strata, a missing arm, a gauge) | Every one failed at 16px: it either became a plain W again or turned to mush. WEFIK leads the wordmark instead |
| **Cite** — a citation enclosing a fact | A strong, ownable idea (provenance), but it does not extend into the confidence and coverage instruments the way the cell does |
| **Notch** — a square with one piece missing | Legible and on-theme, but reads as a generic bookmark or an L at a glance |
| A fixed hue token per domain | Hand-assigned, so it does not extend as domains are added |
| OG cards via Playwright or satori | A headless browser in `pnpm build` is not available in CI and does not scale; satori adds more dependencies and a font format it cannot read. resvg needs neither |

## Reversal

Cheap. The mark lives in `assets/brand/`, regenerated by one script. The OG endpoints and the `@resvg/resvg-js`
dependency can be removed, which returns the card to a single static image. Nothing links to the brand files by
a fixed address.

## Trigger for revisiting

A professional trademark search that finds a conflict; WEFIK adopting one identity for all its properties; or
payload headroom that makes a self-hosted monospace worth its weight.
