# ADR-0009: A wordmark-led identity, with a glyph where a wordmark cannot go

- **Status:** superseded by [ADR-0013](0013-visual-identity-v2.md), which adds a symbol mark, a typeset
  wordmark, colour, and identity generated from the corpus. The record below is kept for its history.
- **Date:** 2026-12-23
- **Deciders:** maintainers. The owner asked for a logo and set its constraints; an AI agent drew it and
  drafted this record, and may propose but not decide

## Context

[`docs/04-design/05-brand.md`](../docs/04-design/05-brand.md) asked for a wordmark and ruled out a symbol.
The owner has since asked for a logo, which contradicts it, so this record amends that document.

There is an engineering reason as well. The wordmark is about ten times as wide as it is tall. In a 16px
favicon it would be under 2px tall, and a 180px touch icon and a 512px maskable icon are square too. The
offline app is a Phase 0 deliverable and has to have an icon.

## Decision

> We will keep the wordmark as the identity, and add one glyph for the slots a wordmark cannot fill.

1. **The wordmark** reads "WEFIK **Dev Docs**". WEFIK has strokes of 11 and Dev Docs strokes of 18, on a
   cap height of 100. Weight tells the two parts apart, never colour.
2. **The glyph** is a W whose down strokes are bold and whose up strokes are light: the same contrast, in
   one letter. It is for the favicon, touch icon, app icon, social card and README. It does not appear in
   the site header or on a page.
3. **Both are drawn, not typeset.** They are hand-written SVG and contain no font outlines, so no font
   licence applies to them.
4. **The mark has one colour:** the text colour of the surface it sits on. It does not use the brand
   colour, which stays reserved for links, focus and the active state.
5. **The prohibitions stay:** no illustration style, mascot, gradient, shadow or pattern library.
6. **WEFIK is credited in text,** where readers and machines look: the footer, the `publisher` in the
   structured data, the attribution strings and the social card. The surfaces of Phase 2 follow the same
   rule: `llms.txt`, every chunk, the bulk export, and `ATTRIBUTION.txt` in the offline bundles. The
   credit is not part of the mark.

## What it was checked against

This is engineering guidance written by engineers, not legal advice. Nobody here can say whether the mark
conflicts with someone else's. **It needs a professional trademark search, in each country that matters,
before it is registered or used commercially.**

What was done, on 2026-12-23:

- The candidates were compared by eye with the current icons of MDN, DevDocs, W3Schools, Read the Docs,
  Docusaurus, Astro, docsify, Mintlify, the Rust documentation, Wikipedia, WordPress, Webflow, Wix, W3C
  (its older icon), WebAssembly, Wattpad, Wolfram, Weebly, WIRED, Windsurf and The Wall Street Journal
- Four web searches looked for descriptions of similar marks: three for a W with a line under it, one for
  a W with alternating thick and thin strokes. The first three led to a different design, as the table of
  alternatives records. The last found several registered W marks for software, none described that way

What was not done: no trademark register was searched and no image search was run. The icons of Devhints,
GitBook, cppreference, Wise and Warp could not be fetched, and WooCommerce's came back blank. A single
letter W is a common subject for a mark, so a close neighbour is likely to exist.

WEFIK already has a mark of its own on `wefik.in`, a folded W in lime green. It was looked at and not
used: it is shaded with gradients, which the brand rules forbid, and it belongs to the whole company.
Whether the two should be related is for the owner to decide.

## Measured

| Test | Result |
|---|---|
| Readable at 16px | A W, on white, grey and dark tab strips, as SVG and as PNG |
| One colour | It never has more than one. Still distinct in greyscale at 60% contrast |
| Contrast, at least 4.5:1 | 17.63:1 on the light surface, 15.53:1 on the dark one |
| Wordmark under 4 KB | 1,077 bytes. It adds about 460 bytes to a compressed page |
| Safe area of the maskable icon | The corners of the W are 181px from the centre. Launchers keep 204px |

## Consequences

### Positive
- Every icon slot is filled by a file made for it
- A mark in one colour works in print, in forced colours and in either theme without a second version
- The wordmark is part of the page's HTML, so it adds no request

### Negative
- A plain W is not memorable. The brand rules ask for that, but it also makes the mark hard to protect
- WEFIK and WEFIK Dev Docs now have two unrelated W marks
- The letters exist only as drawings. A new product name in the same style means drawing more of them

### Neutral
- The PNG files are made from the SVG ones by a script, and both are kept in Git

## Alternatives considered

| Alternative | Why not |
|---|---|
| Wordmark only, as the brand document had it | Cannot fill a square icon |
| A W above a horizontal line, like an underlined link | It was the first choice. A search index describes US trademark application 88555457 as the letter W above a horizontal line. The record itself could not be opened, so its owner and its field are unknown to us |
| A W with one light half and one bold half | The two bold strokes run together at 16px |
| A W built from four separate slanted strokes | Too close to MDN's icon |
| A W that ends in a tick | It would put a claim of verification on pages nobody has verified |
| Letters set in Inter and converted to outlines | Raises a question about the font licence that drawing avoids |
| "by WEFIK" inside the logo | Unreadable at 16px, and the first thing a social card crops |

## Reversal

Cheap. The files are in `assets/brand/` and nothing links to them by a fixed address, so replacing them
replaces the mark everywhere on the next build.

## Trigger for revisiting

A professional search that finds a conflict, or WEFIK adopting one identity for all of its properties.
