# Style guide

The voice of the corpus. Consistency matters more than any individual preference here: a reader
moving between a Rust page and a Postgres page should not feel they have changed websites.

## Voice

**Direct, precise, unhurried, never salesy.** We are a reference, not a pitch.

| Write | Not |
|---|---|
| "`reduce()` calls `callbackFn` once per element." | "`reduce()` is a powerful method that lets you elegantly..." |
| "This throws `TypeError` if the array is empty and no `initialValue` is given." | "Be careful — it might not work as expected!" |
| "Use `structuredClone()` for deep copies of structured data." | "You should probably just use `structuredClone()`." |
| "This is slower than a `for` loop for large arrays." | "This is blazing fast!" |

### Banned words and phrases

Rejected in review. Most are filler; the rest are condescending.

`simply` · `just` · `easy` · `easily` · `obviously` · `of course` · `clearly` ·
`powerful` · `seamless` · `blazing fast` · `robust` · `leverage` (as a verb) ·
`utilize` (use "use") · `best-in-class` · `cutting-edge` · `game-changing` ·
`as we all know` · `it goes without saying` · `basically` · `essentially` (when it adds nothing) ·
`in today's world` · `delve` · `dive deep` · `unlock` · `supercharge` · `revolutionary`

**Why `simply` and `just` are banned:** when a reader is stuck, "simply do X" tells them the
problem is them. If it were simple they would not be reading. This single rule improves
documentation more than any other.

### Person and tense

- **Second person** for instructions: "You pass a callback."
- **Third person** for behaviour: "`reduce()` returns the accumulated value."
- **Present tense** always. Not "will return" — "returns".
- **Active voice.** "The parser rejects malformed input", not "malformed input is rejected".
- **Never first person plural** for the project's opinions in reference content. Opinions belong
  in explicitly-marked recommendation blocks.

## Structure

### Lead with the answer

The first sentence after the title answers the question the title asks. No preamble, no history,
no "before we begin".

```
✅  `Cache-Control` tells caches how, and for how long, a response may be stored.

❌  Caching is one of the most important aspects of web performance. In this
    article we will explore the `Cache-Control` header...
```

### Write for chunking

A reader arriving mid-page — or a retrieval system quoting one section — must still understand it.

| Rule | Reason |
|---|---|
| Name the subject in each section, do not rely on "it" | Pronouns lose their referent when chunked |
| No "as mentioned above" / "see the previous section" | The previous section may not be present |
| Each heading is a complete, searchable noun phrase | Headings become chunk titles |
| State version scope locally where it varies | A chunk carries its own scope or it is wrong |

This reads as mildly repetitive to someone reading top-to-bottom. **That is the correct trade.**
One reader is slightly bored; every other consumer is correct. See
[`00-content-model.md`](00-content-model.md#chunking-contract).

### Headings

- Sentence case: "Handling errors", not "Handling Errors"
- Descriptive, not cute: "Parameters", not "The bits you pass in"
- No numbering in text — the renderer handles numbering
- `h2` for major sections, `h3` for subsections. **`h4` and deeper indicate the page should split**

### Paragraphs and lists

- Paragraphs: 2–4 sentences. One idea each.
- Use a **table** for anything with two or more parallel dimensions
- Use a **list** for sequences or unordered sets
- Never a paragraph of comma-separated items that wants to be a list

### Terminology

- Use the upstream's own term, spelled the upstream's way. `Cache-Control`, not `cache control`.
- Define a term on first use per page — not per corpus. Pages are read in isolation.
- Link the first mention of any entity to its reference page, once per page.
- Keep [`../../GLOSSARY.md`](../../GLOSSARY.md) authoritative for cross-domain terms.

## Code in prose

- Inline code for: identifiers, literals, file paths, commands, header names, types
- Not inline code for: concepts, product names, protocol names in prose ("HTTP", not `HTTP`)
- Always include the language on fenced blocks
- See [`05-code-sample-standards.md`](05-code-sample-standards.md) for examples themselves

## Technical precision

**P1 — Quantify.** Not "slow" — "O(n²) in the number of elements" or "roughly 10× slower than X
for inputs above 10,000 items".

**P2 — State scope.** Every behavioural claim names the versions and platforms it holds for, or
inherits them from `compat`.

**P3 — Distinguish must from should.** Use RFC 2119 terms where normative, and mark them as such.
"You must await this" and "you should await this" are different claims.

**P4 — Never hedge to avoid verification.** "This may behave differently in some cases" is not
caution, it is an unverified claim wearing a disguise. Either establish the behaviour or mark the
block `confidence: unverified` and say what is unknown.

**P5 — Separate fact from recommendation.** Facts are sourced. Recommendations are marked as
recommendations and carry a rationale.

P4 is the one agents violate most. Vague hedging *feels* safe and is actually worse than an
honest "we have not checked this", because a reader cannot tell the difference between caution
and ignorance.

## Numbers, dates, versions

- Versions exactly as upstream writes them: `3.12`, `v18.0.0`, `22H2`
- Dates ISO 8601: `2026-11-14`
- **Never "as of this writing", "recently", "currently", "the latest version"** — these are
  guaranteed to become false. Put the date in `last_verified` and let the renderer say it
- Thousands separators in prose; none in code
- Units always stated: `200 ms`, `1.5 MB` (space before unit in prose)

## Inclusive and precise language

- `allowlist` / `blocklist`, not the older pair
- `primary` / `replica`, not the older pair
- Singular "they" for a person of unknown gender
- No violent metaphors for routine operations ("kill" is correct for a signal; "nuke your
  database" is not)
- No assumptions about the reader's background, employer, or hardware

## Accessibility in writing

- Every diagram has a text description that conveys the same information
- Never convey meaning by colour alone — "the red rows" fails for a large minority of readers
- Link text is descriptive: "see the HTTP caching reference", never "click here" or a bare URL
- Tables have real headers; no layout tables

## Length discipline

Per-type ranges are in [`02-page-types.md`](02-page-types.md). Over the ceiling, split. Under the
floor, the page is probably a stub and does not count toward coverage.

## Review checklist

Reviewers check, in this order:

1. Is the first sentence the answer?
2. Is every normative claim sourced with a `pinned_ref`?
3. Does each section stand alone when chunked?
4. Any banned words?
5. Are facts and recommendations clearly separated?
6. Does every example run?
7. Is version scope explicit?
8. Does it respect the length range?

---

*Next: [Code sample standards](05-code-sample-standards.md).*
