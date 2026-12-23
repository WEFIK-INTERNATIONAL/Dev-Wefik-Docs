# Design principles

The design job here is unusual. This is not a product that wants engagement, a brand that wants
recall, or a marketing site that wants conversion. It is a **reference that wants to get out of
the way**.

The reader is mid-task, slightly frustrated, and wants to leave as fast as possible. Good design
here means they leave fast and come back later. Every decision below follows from that.

## The seven principles

### 1. Density is a feature

Developers reading reference material want **more information per screen**, not less. The
generous whitespace and 65-character measure that suit a blog post actively harm a parameter
table or a cheatsheet.

- Reference tables are compact and scannable
- Cheatsheets match devhints density or they are wrong
- Line length up to 90ch for prose — technical prose contains long identifiers that must not wrap
- Vertical rhythm is tight; wasted vertical space is a cost paid on every lookup

**Not an excuse for clutter.** Dense means high signal, not high noise.

### 2. The answer is above the fold

The signature, the syntax, the first code sample — visible without scrolling at 1366×768, the
most common developer laptop resolution. Navigation chrome, breadcrumbs, metadata banners and
tables of contents all compete with the answer for that space, and the answer wins every time.

### 3. Scanning beats reading

Nobody reads a reference page top to bottom. They scan for a heading, a parameter name, a code
block.

- Headings visually distinct and consistently positioned
- Parameter names in a left column, always
- Code blocks visually separated and immediately recognisable
- Consistent block positions across pages, so the eye learns where to look
- `Ctrl-F` must find everything on the page — **nothing lazy-loaded, nothing collapsed by default**

### 4. Typography is the interface

There are essentially no graphics. Type *is* the design.

- One text face, one mono face. Both self-hosted, subset, variable
- A deliberate type scale, not arbitrary sizes
- Code and prose visually distinct at a glance
- Mono metrics chosen so code blocks align predictably

### 5. Never convey meaning by colour alone

Compat support states, diff markers, confidence badges, callout types — each carries a shape, a
symbol or a word in addition to colour. This is an accessibility requirement and it also
survives printing, greyscale and poor displays.

### 6. Dark mode is co-equal, not an afterthought

A large majority of developers read in dark mode. Both themes are designed, both are tested, both
are in the token system from day one, and screenshots in review show both.

### 7. No motion that delays information

- No entrance animations on content
- No skeleton screens — static HTML arrives already rendered
- Transitions only for state the reader initiated, under 150ms
- `prefers-reduced-motion` honoured absolutely

## Deliberate absences

| Absent | Why |
|---|---|
| Hero sections on content pages | Pushes the answer below the fold |
| Carousels, accordions on reference content | Breaks `Ctrl-F` and chunking |
| Modal dialogs | Interrupts the task |
| Sticky elements beyond a slim header | Steals vertical space on small screens |
| Illustrations for decoration | Payload cost, zero information |
| Loading spinners on content | Content is static; there is nothing to load |
| Cookie banner | No cookies |
| Newsletter prompts, upsells, interstitials | We are a reference |

## Layout model

Three regions, consistent across page types:

```
┌──────────────────────────────────────────────────────┐
│ Header: logo · search · target lens · theme          │  ≤ 48px
├───────────┬──────────────────────────┬───────────────┤
│ Nav       │ Content                  │ On-page TOC   │
│ (topic    │ (max 90ch prose,         │ (sticky,      │
│  tree)    │  full width for tables)  │  ≥ 1280px)    │
│ ≥ 1024px  │                          │               │
└───────────┴──────────────────────────┴───────────────┘
```

- **< 768px**: content only; nav and TOC behind a single control
- **768–1024px**: content + collapsible nav
- **≥ 1024px**: nav + content
- **≥ 1280px**: all three

Tables and code blocks may exceed the prose measure and use the full content width. Constraining
a 7-column compat table to 65ch is a readability failure, not a discipline.

## Print

Reference pages are printed and PDF'd more than anyone expects — for review, for offline study,
for air-gapped environments.

- Print stylesheet: no nav, no search, expanded URLs for links
- Code blocks that do not clip
- Compat tables that paginate sensibly
- Source and verification metadata always included — a printed page must still say when it was
  verified

## How design decisions get made

1. Does it make the answer faster to find? → likely yes
2. Does it add payload? → justify against the [budget](../01-architecture/07-performance-budget.md)
3. Does it work without JS, keyboard-only, at 200% zoom, in both themes? → required
4. Does it survive chunking and printing? → required for content
5. Does it look good? → last, and genuinely does matter, but never at the cost of 1–4

---

*Next: [Design tokens](01-design-tokens.md).*
