# Translation and internationalisation

**Status: deferred.** The architecture accommodates it from day one; the work does not start
until the unparking condition is met. This document exists so that the day-one decisions do not
foreclose it — retrofitting i18n into a corpus is vastly more expensive than designing for it.

## Why deferred

Translation multiplies every maintenance cost by the number of locales, and a *stale* translation
is worse than no translation: a reader in their own language has no signal that they are reading
something eighteen months behind the English page. Several large documentation projects have
learned this expensively.

The honest sequencing is: get English right, get the verification loop running, *then* translate.

**Unparking condition:** one locale has (a) ≥ 90% tranche-1 coverage demand in ≥ 3 domains,
(b) a committed native-speaker review group, and (c) an automated staleness link between
translation and source.

## Day-one decisions that keep the door open

These cost almost nothing now and are expensive later.

| Decision | Made now |
|---|---|
| URL shape | `/{locale}/{domain}/...`, with `/` defaulting to `en`. Reserved from Phase 0 |
| `lang` attribute | Always emitted, always correct |
| Content IDs | Locale-independent. A translation shares the source page's `id` plus a `locale` field |
| Code samples | **Never translated.** Identifiers, keywords and output stay as-is |
| Entity names | **Never translated.** `Array.prototype.reduce` is `Array.prototype.reduce` everywhere |
| Dates and numbers | ISO 8601 in data; formatted at render per locale |
| Text direction | CSS uses logical properties (`margin-inline-start`) throughout, so RTL works without a second stylesheet |
| String extraction | All UI chrome strings in a single message catalogue from Phase 0, even with one locale |
| Fonts | Subsetting pipeline supports additional scripts without re-architecture |

The logical-properties rule is the one that silently saves the most work. Retrofitting RTL into a
stylesheet written with `margin-left` is a full restyle.

## Translation model, when it starts

**Source-linked, never forked.** Every translated page records:

```yaml
locale: "hi"
translation_of: "reference/languages/javascript/builtins/array/reduce"
source_commit: "a1b2c3d"
source_last_verified: "2026-11-14"
translation_status: current | stale | outdated
```

`translation_status` is computed, never hand-set: when the source page changes, every translation
flips to `stale` automatically and renders a banner linking to the English original. The reader
always knows.

## What gets translated, in order

1. UI chrome and navigation
2. Concept pages — highest value; explanation benefits most from the reader's own language
3. Tutorials — the beginner audience is the least likely to read comfortably in English
4. Guides and recipes
5. Reference pages — **lowest** priority: they are mostly identifiers, signatures and tables,
   which are already language-neutral

This order is the opposite of the instinctive one. Reference pages look easiest to translate and
deliver the least benefit per word, because their information content is overwhelmingly symbols.

## Machine translation

Permitted as a **first draft only**, and only when:

- It is reviewed by a native speaker before publication
- The page carries `confidence` no higher than its English source
- Technical terms are checked against a per-locale glossary
- Code and identifiers are provably untouched

Machine-translated-and-unreviewed content is **never published**. The reasoning is the same as
for AI-generated English content: plausible-sounding wrongness in a language the maintainers
cannot read is unreviewable, and therefore unaccountable.

## Locale priority, when unparked

Assessed on developer-population size, English-proficiency gap, and existing coverage of
technical material in that language. Hindi, Spanish, Portuguese, Indonesian, Arabic, Japanese and
Mandarin are the obvious candidates. The *gap* criterion matters most: a language with excellent
existing technical documentation needs us less than one without.

---

*Next: [Coverage map](08-coverage-map.md).*
