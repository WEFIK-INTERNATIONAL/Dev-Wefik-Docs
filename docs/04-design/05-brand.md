# Brand

The brand job here is restraint. A reference earns trust by looking precise and staying out of
the way, not by being memorable.

## Positioning

> **WEFIK Dev Docs — the knowledge layer for software.**

Not "the best documentation site". Not "learn to code". A *layer*: something other things are
built on, which is the actual ambition and the actual business case.

## Voice

| We are | We are not |
|---|---|
| Precise | Pedantic |
| Direct | Blunt |
| Thorough | Exhausting |
| Honest about gaps | Falsely modest |
| Confident where verified | Confident everywhere |

The distinguishing habit: **we say what we do not know.** A staleness banner, an `unverified`
badge, a coverage figure of 12% shown plainly. That is the brand — not a slogan.

## Naming

| Context | Form |
|---|---|
| Full | WEFIK Dev Docs |
| Short | Dev Docs |
| Domain | `dev.wefik.in` |
| Never | "WefikDocs", "Wefik Developer Network", "WDD" |

## Visual identity

Set by [ADR-0013](../../adr/0013-visual-identity-v2.md), which supersedes ADR-0009. The files and the rules
for using them are in [`assets/brand/`](../../assets/brand/README.md).

- **A symbol mark — the coverage quad.** Four cells, three documented and one still open: measured coverage,
  with the gap shown. It is the same shape as the confidence and coverage instruments. One ink; it survives
  16px, greyscale and a square crop
- **A typeset wordmark.** "**WEFIK** Dev Docs" in the site's Inter, WEFIK at 700 and "Dev Docs" at 500.
  Weight tells the two apart, and WEFIK leads
- **The mark and the wordmark sit together** in the header; the glyph may appear on a surface now that it
  carries an idea
- **Colour belongs to the identity surfaces** — the social card, the coverage page, per-domain accents and the
  confidence states — always from a token, and never the only thing carrying a meaning. The reading column
  keeps brand colour for links, focus and the active state alone
- **Still no gradient, mascot, shadow, texture or pattern library,** and no decoration that fails chunking,
  printing or a slow connection

## Tone across surfaces

| Surface | Tone |
|---|---|
| Content | Reference voice — see the [style guide](../02-content/04-style-guide.md) |
| UI copy | Minimal, functional. "Search" not "Find your answer" |
| Errors | Plain and actionable |
| Empty states | Honest and useful: "No pages on this yet. Here's what we have nearby" |
| Commit messages, issues | Direct, technical |

### UI copy rules

- Verbs for actions: "Copy", "Search", "Report an error"
- No exclamation marks
- No "Oops!", no "Uh oh"
- No personality in error states. A reader hitting an error is already annoyed

## What the brand promises

Three things, and only things we can mechanically keep:

1. **Everything here is dated.** You can always tell how current it is
2. **Everything here is sourced.** You can always check where it came from
3. **Everything here is free and portable.** You can download it, mirror it, and build on it

Each is a *mechanism* in this plan, not a marketing claim: `last_verified` rendering, the
`sources[]` gate, and the CC licensing plus bulk export. A brand promise that is not enforced by
a CI gate is a brand promise that will be broken.

## Anti-brand

Things we will not do, because they are what the category does and what makes it distrusted:

- No "The Ultimate Guide To…" content
- No SEO content written for crawlers
- No engagement mechanics — streaks, badges, gamification
- No newsletter interstitials
- No "top 10" listicles
- No AI-written filler to fill coverage gaps. **A visible gap is more honest and more useful than
  a plausible page**

---

*Design section complete. Next: [AI strategy](../05-ai/00-ai-strategy.md).*
