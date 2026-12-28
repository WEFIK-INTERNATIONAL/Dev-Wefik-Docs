# Design tokens

The single source of styling truth. Implemented as CSS custom properties in
`src/styles/tokens.css`. **No hard-coded values anywhere else in the codebase** — a hex code in a
component file is a bug, caught in review.

## Why tokens rather than a utility framework

See [`../01-architecture/01-tech-stack-decision.md`](../01-architecture/01-tech-stack-decision.md).
Short version: density is a product requirement, which needs a deliberately tuned scale, and
contributors authoring MDX should not need to learn a utility vocabulary.

## Colour

Semantic names only. Never `--blue-500` in a component — a component asks for
`--color-link`, and the theme decides what that is.

```css
:root {
  /* Surfaces */
  --color-bg:              #ffffff;
  --color-bg-subtle:       #f7f8f9;
  --color-bg-code:         #f5f6f7;
  --color-bg-raised:       #ffffff;

  /* Text */
  --color-text:            #16191d;
  --color-text-muted:      #5a6472;
  --color-text-subtle:     #66707d;
  --color-text-inverse:    #ffffff;

  /* Borders */
  --color-border:          #e2e5e9;
  --color-border-strong:   #c7ccd3;

  /* Brand — used sparingly: links, focus, active nav */
  --color-brand:           #0b63ce;
  --color-brand-hover:     #084b9e;
  --color-link:            var(--color-brand);
  --color-link-visited:    #6b4bb5;

  /* Semantic states — each pairs with a shape or word, never colour alone */
  --color-success:         #1a7f45;
  --color-warning:         #9a6700;
  --color-danger:          #c0372b;
  --color-info:            #0b63ce;

  /* Compat support states */
  --color-compat-yes:      #1a7f45;
  --color-compat-no:       #c0372b;
  --color-compat-partial:  #9a6700;
  --color-compat-unknown:  #66707d;

  /* Confidence badges */
  --color-verified:        #1a7f45;
  --color-inferred:        #9a6700;
  --color-unverified:      #c0372b;

  /* Focus — must be visible on every surface */
  --color-focus:           #0b63ce;
  --focus-ring:            0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-focus);

  /* Per-domain accent — hue angle set inline from the taxonomy; the recipe adapts to the theme */
  --domain-h:              215;
  --domain-accent:         light-dark(hsl(var(--domain-h) 46% 40%), hsl(var(--domain-h) 58% 66%));
}

[data-theme="dark"] {
  --color-bg:              #0f1115;
  --color-bg-subtle:       #161920;
  --color-bg-code:         #11141a;
  --color-bg-raised:       #1a1e26;

  --color-text:            #e6e9ee;
  --color-text-muted:      #a0a9b6;
  --color-text-subtle:     #7f8895;
  --color-text-inverse:    #0f1115;

  --color-border:          #262b34;
  --color-border-strong:   #3a414d;

  --color-brand:           #5fa8ff;
  --color-brand-hover:     #8cc0ff;
  --color-link-visited:    #b79cf0;

  --color-success:         #4ec27d;
  --color-warning:         #e0a53b;
  --color-danger:          #f0736a;
  --color-info:            #5fa8ff;

  --color-compat-yes:      #4ec27d;
  --color-compat-no:       #f0736a;
  --color-compat-partial:  #e0a53b;
  --color-compat-unknown:  #7f8895;

  --color-verified:        #4ec27d;
  --color-inferred:        #e0a53b;
  --color-unverified:      #f0736a;

  --color-focus:           #5fa8ff;
}
```

**Contrast requirements, verified in CI:** body text ≥ 7:1 (WCAG AAA), large text and UI
components ≥ 4.5:1, focus indicator ≥ 3:1 against both adjacent colours. Checked by a token test,
not by eye — eyes are unreliable and colours drift across edits.

**How the theme is chosen.** `src/styles/tokens.css` writes each pair as `light-dark(light, dark)`, so
a token cannot exist in one theme only. `color-scheme` follows the reader's system setting, and
`data-theme` on `<html>` overrides it. Neither needs JavaScript on the page.

## Typography

```css
:root {
  --font-sans: "Inter var", "Inter var fallback", -apple-system, BlinkMacSystemFont, "Segoe UI",
               Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, "SF Mono",
               Menlo, Consolas, "Liberation Mono", monospace;

  /* Scale — 1.200 minor third, tuned for density */
  --text-2xs:  0.6875rem;  /* 11px — table metadata, badges */
  --text-xs:   0.75rem;    /* 12px — captions, compat cells */
  --text-sm:   0.8125rem;  /* 13px — code, dense tables */
  --text-base: 0.9375rem;  /* 15px — body. Deliberately below 16px for density */
  --text-md:   1.0625rem;  /* 17px — lead paragraph */
  --text-lg:   1.25rem;    /* 20px — h3 */
  --text-xl:   1.5rem;     /* 24px — h2 */
  --text-2xl:  1.875rem;   /* 30px — h1 */
  --text-3xl:  2.25rem;    /* 36px — landing pages only */

  --leading-tight:  1.25;
  --leading-snug:   1.4;
  --leading-normal: 1.6;
  --leading-code:   1.5;

  --tracking-tight: -0.011em;
  --tracking-normal: 0;
  --tracking-wide:  0.02em;   /* small caps, badges */

  --weight-normal:   400;
  --weight-medium:   500;
  --weight-semibold: 600;
  --weight-bold:     700;

  --measure-prose: 90ch;
  --measure-lead:  75ch;
}
```

> **On the 15px body size.** It is deliberate and it is the kind of decision that gets reverted
> by someone who has not read this. Technical reference content is scanned, not read
> continuously, and 15px at 1.6 line-height with a 7:1 contrast ratio measurably fits more
> parameter rows on screen without harming legibility. Readers who need larger text get it from
> browser zoom and OS text scaling, both of which the layout supports to 200% without reflow
> breakage. **Changing this requires evidence, not preference.**

## Spacing

A 4px base scale. Nothing off-scale.

```css
:root {
  --space-0:   0;
  --space-px:  1px;
  --space-1:   0.25rem;   /*  4px */
  --space-2:   0.5rem;    /*  8px */
  --space-3:   0.75rem;   /* 12px */
  --space-4:   1rem;      /* 16px */
  --space-5:   1.25rem;   /* 20px */
  --space-6:   1.5rem;    /* 24px */
  --space-8:   2rem;      /* 32px */
  --space-10:  2.5rem;    /* 40px */
  --space-12:  3rem;      /* 48px */
  --space-16:  4rem;      /* 64px */

  /* Semantic */
  --space-block:      var(--space-6);   /* between content blocks */
  --space-section:    var(--space-10);  /* before an h2 */
  --space-table-cell: var(--space-2) var(--space-3);
  --space-code-pad:   var(--space-4);
}
```

## Borders, radii, elevation

```css
:root {
  --radius-sm:   3px;
  --radius-md:   6px;
  --radius-lg:   10px;
  --radius-full: 9999px;

  --border-width: 1px;
  --border-width-strong: 2px;

  /* Elevation is borders first, shadow second. Flat reads as precise */
  --shadow-sm: 0 1px 2px rgb(0 0 0 / 0.06);
  --shadow-md: 0 2px 8px rgb(0 0 0 / 0.08);
  --shadow-lg: 0 8px 24px rgb(0 0 0 / 0.12);
}
```

## Layout

```css
:root {
  --layout-nav-width:   264px;
  --layout-toc-width:   216px;
  --layout-content-max: 1240px;
  --layout-header-h:    48px;
  --layout-gutter:      var(--space-6);

  --bp-sm:  480px;
  --bp-md:  768px;
  --bp-lg:  1024px;
  --bp-xl:  1280px;
  --bp-2xl: 1536px;
}
```

## Motion

```css
:root {
  --duration-instant: 0ms;
  --duration-fast:    100ms;
  --duration-normal:  150ms;
  --easing-standard:  cubic-bezier(0.2, 0, 0.2, 1);
}

@media (prefers-reduced-motion: reduce) {
  :root { --duration-fast: 0ms; --duration-normal: 0ms; }
}
```

Nothing exceeds 150ms. Anything slower is perceptible delay on a site whose job is speed.

## Z-index

```css
:root {
  --z-base: 0;
  --z-sticky: 10;
  --z-header: 20;
  --z-dropdown: 30;
  --z-search-overlay: 40;
  --z-skip-link: 50;
}
```

A closed scale. Arbitrary `z-index: 9999` is a bug.

## Rules

1. **No raw values in components.** Everything references a token.
2. **No new tokens without a use case.** A token used once is a hard-coded value with ceremony.
3. **Semantic names, never descriptive.** `--color-danger`, not `--color-red`.
4. **Every token works in both themes.** A token defined only in light mode is incomplete.
5. **Contrast verified in CI**, not by eye.
6. **Token changes are reviewed as design changes** — they affect every page at once.

## Logical properties

All spacing and layout uses logical properties (`margin-inline-start`, `padding-block-end`,
`border-inline-start`) rather than physical ones. This is a day-one requirement, not a future
refactor: it costs nothing now and means RTL support later is a `dir` attribute rather than a
full restyle. See [`../02-content/07-translation-i18n.md`](../02-content/07-translation-i18n.md).

---

*Next: [Component inventory](02-component-inventory.md).*
