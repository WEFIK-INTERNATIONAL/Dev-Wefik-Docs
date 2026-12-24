# Accessibility

**Target: WCAG 2.2 Level AA, with AAA contrast on body text.** This is an acceptance criterion
checked in CI, not an aspiration reviewed later.

## Why this is non-negotiable here

A reference is infrastructure. If a developer cannot read the reference, they cannot do their
job. Documentation is also disproportionately consumed with assistive technology, at high zoom,
on poor displays, in bright sunlight, and by people who are tired and frustrated — which is a
sizeable fraction of all reading.

The commercial argument is irrelevant. The correct argument is that a knowledge base that
excludes readers is not a knowledge base.

## Requirements

### Structure

- One `h1` per page; heading levels never skip
- Landmarks: `header`, `nav`, `main`, `aside`, `footer`, each labelled where repeated
- Skip link, first in tab order, visible on focus
- Lists marked up as lists; tables as tables with real `th` and `scope`
- No layout tables, ever
- Reading order matches visual order in the DOM

### Keyboard

- Everything interactive reachable and operable by keyboard
- Visible focus indicator on every focusable element, ≥ 3:1 against both adjacent colours
- No keyboard traps
- Logical tab order; no positive `tabindex`
- Shortcuts (`/`, `k`, `g` `d`) do not fire while a text input has focus, are documented on the
  accessibility page, and can be turned off there (WCAG 2.1.4)
- Search dialog: focus trapped while open, `Esc` closes, focus returns to the trigger

### Colour and contrast

| Element | Minimum | Target |
|---|---|---|
| Body text | 4.5:1 | **7:1** |
| Large text (≥ 18.66px bold / 24px) | 3:1 | 4.5:1 |
| UI components, borders | 3:1 | 4.5:1 |
| Focus indicator | 3:1 | 4.5:1 |

- **Never colour alone.** Compat states carry a symbol (`✓ ✗ ~ ?`), confidence badges carry a word,
  diffs carry `+`/`-`, callouts carry an icon and a label
- Verified in CI against the token values in both themes

### Text and zoom

- Reflows without horizontal scroll to 320px width at 400% zoom
- Respects browser font-size settings; all type in `rem`
- No text in images
- Line height ≥ 1.5 for body; paragraph spacing ≥ 2× font size
- Text spacing overrides (WCAG 1.4.12) do not break layout

### Images and diagrams

- Decorative images: `alt=""`. There are almost none
- Diagrams: `alt` with a short description, **plus a full text description** that conveys the
  same information, in the page body or a disclosure
- Build-time SVG with `role="img"` and a `title`

**A diagram without an equivalent text description does not pass review.** The text description
is also what makes the diagram's content retrievable, so this is a correctness requirement as
much as an access one — a diagram is invisible to chunking.

### Motion

- `prefers-reduced-motion` honoured; all transitions become instant
- No auto-playing anything
- No parallax, no scroll-jacking

### Forms

Only the search input exists.
- Programmatically associated label
- Errors announced via a live region
- No placeholder-as-label

### Live regions

- Search results announce their count politely
- Theme and target-lens changes announce
- No assertive regions — nothing here is urgent enough to interrupt a screen-reader user

### Language

- `lang` on `html`, always correct
- `lang` on any inline foreign-language text
- Code blocks are not natural language: `translate="no"` where appropriate, so machine translation
  does not corrupt identifiers

## Code blocks specifically

The hardest accessibility problem on a documentation site, and usually done badly.

- Focusable so keyboard users can scroll them
- `role="region"` with an accessible name when scrollable
- Copy button labelled ("Copy code to clipboard"), with a `aria-live` confirmation
- Syntax highlighting never the sole carrier of meaning
- Long lines scroll horizontally; **never wrapped in a way that changes the code's meaning**
- Line numbers not selectable, so copying does not take them

## Testing

| Layer | Tool | When |
|---|---|---|
| Automated | `axe-core` on every page type | Every CI run — **blocking** |
| Contrast | Token test against both themes | Every CI run — blocking |
| Lighthouse a11y | Sampled pages | Every deploy — must be 100 |
| Keyboard | Scripted keyboard-only walkthrough | Every release |
| Screen reader | NVDA + Firefox, VoiceOver + Safari | Each phase gate |
| Zoom | 200% and 400% reflow check | Each phase gate |

**Automated testing catches perhaps 30–40% of real accessibility problems.** The manual gates are
not optional extras; they are where the remaining majority is found. A project that only runs
axe and declares itself accessible has measured its tooling, not its accessibility.

## Known tensions

Stated honestly, because pretending there are none leads to quiet violations.

| Tension | Resolution |
|---|---|
| Density vs. spacing | Density stays, but line-height ≥ 1.5 and spacing overrides must not break. Density is achieved through type scale and table design, never by cramping line height |
| 15px body text vs. readability | Contrast raised to 7:1, `rem` units throughout, zoom to 400% supported. Readers who need larger text get it from the browser; the layout does not fight them |
| Compat grids vs. screen readers | Rendered as a real table with headers and `scope`, plus a per-row text summary available to assistive technology |
| Horizontal code scroll vs. no-scroll guidance | WCAG permits horizontal scroll where content requires it. Code requires it; wrapping changes meaning |

## Statement

A public accessibility statement at `/accessibility`: conformance level, known issues, testing
approach, and how to report a barrier. Updated at each phase gate, including the known issues —
a statement that lists no known issues is either untested or untrue.

---

*Next: [Brand](05-brand.md).*
