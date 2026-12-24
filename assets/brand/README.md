# Brand files

The identity of WEFIK Dev Docs. [ADR-0013](../../adr/0013-visual-identity-v2.md) records why it looks the way
it does, what it was compared with, and what nobody has checked yet. It supersedes ADR-0009.

> **Before you register this mark or use it commercially, have a professional search done.** This is
> engineering guidance written by engineers, not legal advice.

## Files

| File | Use it for |
|---|---|
| `glyph.svg` | The symbol mark — the coverage quad. Inline anywhere; it takes the colour of the text around it |
| `favicon.svg` | The browser tab. Carries its own colours and follows the reader's theme |
| `favicon-32.png` | The tab, in browsers that do not draw SVG icons |
| `apple-touch-icon-180.png` | An iOS home screen |
| `maskable-512.png` | App launchers that crop to a circle or a rounded square |

The **wordmark** is set in Inter as live text — "**WEFIK** Dev Docs", 700 then 500 — wherever there is HTML;
see `src/components/site/SiteHeader.astro`. The **social card** is generated per page at build time from the
page's own data; see `tooling/src/og.ts` and `src/pages/og/`. Neither is a file here.

## The mark

The coverage quad: four cells of a declared universe, three documented and one still open — measured coverage,
with the gap shown. The same cell is the confidence and coverage instrument. One ink: the three filled cells
and the one open cell all take `currentColor`.

## Rules

- **One ink.** `#16191d` on light surfaces, `#e6e9ee` on dark ones, or plain black or white in print. Colour on
  the identity surfaces — the social card, the coverage page, per-domain accents — comes from tokens, never from
  the mark
- **Smallest size:** the glyph at 16px
- **Clear space:** an eighth of the glyph's width on every side
- **Never** add a gradient, shadow, texture or animation; stretch, slant or rotate it; or colour one cell
  differently from the rest — except the single open cell, which is the idea

## Changing it

The SVG files are written by hand and are the source. The PNG icons are made from `glyph.svg`:

```bash
node --import tsx assets/brand/render.ts
```

The glyph's paths are copied into `favicon.svg`, because an image file cannot load another.
`tests/unit/brand.test.ts` fails when the copies differ, when a PNG has the wrong size, when the mark loses its
one open cell, or when a file breaks a rule above.

## Licence

[`LICENSE-CONTENT`](../../LICENSE-CONTENT) does not say which licence covers these files. Until the owner
decides, ask before you use them outside this project.
