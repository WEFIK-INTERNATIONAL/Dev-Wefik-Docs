# Brand files

The identity of WEFIK Dev Docs. [ADR-0009](../../adr/0009-visual-identity.md) records why it looks the way
it does, what it was compared with, and what nobody has checked yet.

> **Before you register this mark or use it commercially, have a professional search done.** This is
> engineering guidance written by engineers, not legal advice.

## Files

| File | Use it for |
|---|---|
| `wordmark.svg` | The site header, inline in the page. Takes the colour of the text around it |
| `wordmark-lockup.svg` | The README and the social card. Load it with `<img>`: it carries its own colours |
| `glyph.svg` | Any square slot with no better file. Takes the colour of the text around it |
| `favicon.svg` | The browser tab. Changes colour with the reader's theme |
| `favicon-32.png` | The browser tab, in browsers that do not draw SVG icons |
| `apple-touch-icon-180.png` | An iOS home screen, and app launchers that do not crop |
| `maskable-512.png` | App launchers that crop to a circle or a rounded square |
| `og-default.png` | The card shown when a page is shared. The one image that credits WEFIK |

## Rules

- **Use the wordmark wherever it fits.** The glyph is for square slots only. It is not decoration, so it
  does not belong in the site header or on a page
- **One colour:** `#16191d` on light surfaces, `#e6e9ee` on dark ones, or plain black or white in print.
  Never the brand blue, which is reserved for links, focus and the active state
- **Smallest sizes:** the wordmark at 12px tall, the glyph at 16px
- **Clear space:** half the height of the wordmark on every side, and an eighth of the width of the glyph
- **The short form** is "Dev Docs", with "WEFIK" cropped off. The header uses it on narrow screens

Never:

- add a gradient, shadow, outline, bevel, texture or animation
- stretch, slant or rotate it, or change the weight of a stroke
- colour one part differently from the rest
- put "by WEFIK" next to it. [The credit belongs in text](../../docs/04-design/05-brand.md)
- set the name in a font and call it the logo

## Changing it

The SVG files are written by hand and are the source. The PNG files are made from them:

```bash
node assets/brand/render.ts
```

The glyph's path is repeated in `favicon.svg` and `wordmark-lockup.svg`, and the letters of
`wordmark.svg` in the lockup, because an image file cannot load another. `tests/unit/brand.test.ts` fails
when the copies differ, when a PNG has the wrong size, or when a file breaks a rule above.

## Licence

[`LICENSE-CONTENT`](../../LICENSE-CONTENT) does not say which licence covers these files. Until the owner
decides, ask before you use them outside this project.
