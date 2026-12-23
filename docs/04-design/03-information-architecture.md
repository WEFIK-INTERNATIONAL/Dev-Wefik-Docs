# Information architecture

How a reader gets from "I have a question" to "I have the answer".

## Arrival patterns, by expected share

| Pattern | Share | Optimise for |
|---|---|---|
| Search engine → deep page | ~60% | The page standing alone, with no site context |
| On-site search → page | ~25% | Search precision and speed |
| AI system → page or chunk | ~10% and rising | Chunk self-sufficiency, provenance |
| Browse from an index | ~5% | Topic structure |

**~60% of readers never see the homepage.** Every content page must therefore work as a landing
page: it says what it is, what it covers, how current it is, and where it sits — without
requiring the reader to have come through navigation.

This single fact drives most of the IA decisions below. Designing the homepage first, which is
the instinct, optimises for the smallest audience.

## Navigation layers

### 1. Global
Header: logo (→ home), search, target lens, theme. Nothing else. Domains are not in the header —
eleven items does not fit, and a reader deep in a topic is not navigating between domains.

### 2. Domain
`/{domain}/` — landing page with:
- What the domain covers, in a sentence
- The topic tree
- Coverage indicator, honestly stated
- Most-visited and recently-updated entries

### 3. Topic
`/{domain}/{topic}/` — the topic's entities grouped by subtopic, with page type and verification
status per entry. This is the "what do you have on X" page and it is the most useful index on the
site.

### 4. Page
The content. Sidebar shows the current topic's siblings, not the whole corpus.

### 5. Cross-cutting
- `/search`
- `/coverage`
- `/tags/{tag}`
- `/targets/{target}` — everything relevant to Node 22, Python 3.12, Postgres 16
- `/legacy` — the historical tranche, deliberately discoverable

`/targets/{target}` is a view no competitor offers and it falls out of the compat model for free.

## URL structure

```
/{domain}/{topic-path}/{slug}/        content page
/{domain}/{topic-path}/{slug}.md      raw markdown
/{domain}/                            domain index
/{domain}/{topic-path}/               topic index
/search
/coverage
/tags/{tag}
/targets/{target}
/api/v1/...
/llms.txt
```

Page type is absent from human URLs. A reader looking up `reduce` does not care that it is
internally typed `reference`, and putting it in the URL would make the type a thing we can never
change.

## Wayfinding on a page

Every content page, top to bottom:

1. Breadcrumb — domain → topic → page
2. Title (the entity name, exactly)
3. Summary — one sentence
4. **Verification badge** — date, versions, confidence
5. Lifecycle or staleness banner, if applicable
6. The answer — signature, syntax, first example
7. …body…
8. Sources
9. Contributors, last updated, correction link
10. Related entities

Items 1–5 are compact by design. Together they must not push item 6 below the fold at
1366×768 — that is a layout acceptance test, not a guideline.

## Finding across types

The same entity may have a reference page, appear in a cheatsheet, and be used in three recipes.
The reference page is canonical and links to the others under "Also covered in". The entity API
endpoint returns all of them.

This matters because a reader's *approach* differs: one wants the signature, one wants a working
snippet, one wants a reminder. Each should reach their preferred form in one hop from wherever
they land.

## Dead ends

Never a dead end:

- **404** → search for the path's terms, nearest topics, correction link
- **Zero search results** → taxonomy neighbours, cross-ecosystem equivalents, content request
- **Stub page** → explicitly says it is a stub, links to the primary source, invites contribution
- **Unverified page** → says so prominently, links to the primary source

A stub that pretends to be a page is worse than a 404, because the reader spends time before
discovering there is nothing there.

## Mobile

Content-first. Nav and TOC behind one control. The verification badge stays visible. Compat
tables scroll horizontally with a visible affordance rather than being truncated or collapsed —
truncation hides the data and collapse breaks `Ctrl-F`.

## Discovery surfaces

| Surface | Purpose |
|---|---|
| `sitemap.xml` | Crawlers, split per domain |
| `llms.txt` | AI systems — structure and entry points |
| RSS/Atom | New and updated pages, per domain |
| `/coverage` | Contributors looking for gaps |
| `/legacy` | The historical tranche |

---

*Next: [Accessibility](04-accessibility.md).*
