# Data model

The conceptual model behind the corpus. The machine-enforced contract lives in
[`../../schemas/`](../../schemas/); this document explains *why* it has the shape it has.

## Core entities

```
Domain ──< Topic ──< Entity ──< Page
                        │         │
                        │         ├──< Block      (structured content unit)
                        │         ├──< Chunk      (retrieval unit, derived)
                        │         ├──< Source     (provenance)
                        │         └──< CompatRow  (support matrix)
                        │
                        └──< Relationship ──> Entity
```

### Domain
One of eleven fixed top-level areas ([`../00-vision/01-mission-and-scope.md`](../00-vision/01-mission-and-scope.md)).
Closed set. Adding a domain requires an ADR, because domains are URL prefixes, coverage units,
ownership units and staleness classes all at once.

### Topic
A node in the taxonomy tree inside a domain — `languages/python/stdlib/collections`. Defined in
[`../../taxonomy/topics.yaml`](../../taxonomy/topics.yaml). Topics form a tree; cross-cutting
relations use tags and `related[]`, never a second parent.

### Entity
**The pivot of the whole model.** A documentable *thing* in software with identity independent
of any page about it: a function, class, method, property, CSS property, HTTP header, CLI flag,
protocol message, configuration key, algorithm, SQL function, syscall, error code.

An entity has a stable ID: `{domain}/{topic-path}#{entity-name}`, e.g.
`languages/python/stdlib/collections#Counter.most_common`.

Why entities rather than pages? Because the same entity is referenced from a reference page, a
cheatsheet, a recipe and three concept pages, and the compat matrix belongs to the *entity*,
not to any one of those pages. Entity identity is what lets us answer "what do we know about X"
across page types — which is also what a retrieval system needs.

### Page
A document of one of six types, *about* one or more entities. Some pages are about exactly one
entity (reference); some are about many (cheatsheet); some are about none (concept pages may
discuss ideas rather than APIs).

Identity: `{type}/{domain}/{path}`. Stable forever. Renames require a redirect entry; URLs are a
public interface too.

### Block
A structured unit inside a page: a prose section, a signature, a parameter table, a compat
matrix, an example, a caveat, a security note. Blocks carry their own `confidence` and may carry
their own `sources[]`.

**Blocks are why per-claim verification is possible.** Page-level confidence is too coarse — a
page can be solid on syntax and unverified on edge-case behaviour, and conflating those is how a
reader gets misled.

### Chunk
A derived retrieval unit. Generated deterministically at build time from blocks. Never authored.
See [`../05-ai/01-machine-readable-contract.md`](../05-ai/01-machine-readable-contract.md) and
[ADR-0007](../../adr/0007-deterministic-chunking.md).

Properties, which are the whole point:
- **Stable ID** — `{page-id}#chunk-{n}` — survives unrelated edits elsewhere in the page
- **Self-sufficient** — carries entity name, signature summary and scope, so it answers alone
- **Attributed** — carries `sources[]`, `last_verified`, `verified_against`, `confidence`
- **Scoped** — carries the compat scope the claim is true within

### Source
A provenance record. Fields: `type` (spec | rfc | source-code | release-notes | vendor-doc |
openly-licensed-corpus | standard), `url`, `pinned_ref`, `title`, `licence`, `attribution`, `accessed`.
Must resolve to an entry in [`../../sources/registry.yaml`](../../sources/registry.yaml).

### CompatRow
One (target, support) pair. See [ADR-0006](../../adr/0006-generalised-compat-model.md).

```yaml
compat:
  targets:
    - target: python
      since: "3.4"
      until: null
      notes: "Keyword form added in 3.7"
    - target: pypy
      since: "7.3"
      flags: []
      verified_against: "7.3.15"
```

A *target* is any versioned thing support can be asserted against: a language, runtime, engine,
browser, database, OS, or package. Targets are declared in
[`../../taxonomy/targets.yaml`](../../taxonomy/targets.yaml) with their version ordering, so
"since 3.4" can be compared and rendered correctly without per-domain special cases.

### Relationship
Typed edges between entities. A closed vocabulary — open-ended relationship types become
unusable within a year.

| Type | Meaning |
|---|---|
| `alternative_to` | Different approach to the same problem |
| `replaced_by` / `replaces` | Deprecation lineage |
| `requires` | Hard dependency |
| `see_also` | Related, no formal relation |
| `implements` | Implementation of a spec or interface |
| `part_of` / `contains` | Composition |
| `equivalent_in` | Cross-ecosystem analogue (`Array.map` ↔ `list comprehension`) |

`equivalent_in` is the quietly valuable one: it makes "I know this in language A, what is it in
language B" answerable as data, which is a question no existing reference can answer.

## Identity and stability rules

1. **Entity IDs never change.** Renamed upstream → new entity, `replaced_by` edge to the old one.
2. **Page URLs never change.** Moves require a permanent redirect, recorded in
   `content/_redirects.yaml`.
3. **Chunk IDs are stable across unrelated edits.** Derived from block position and a content
   hash of the block, not of the page — so fixing a typo in block 3 does not invalidate the
   embeddings for blocks 1 through 40.
4. **Schema changes are versioned.** `schema_version` in frontmatter; the API advertises the
   schema version it serves.

Rule 3 is not a nicety. Without it, every typo fix triggers a full re-embed of the corpus, which
makes maintenance economically irrational and therefore means maintenance stops happening.

## Versioning model

Three *independent* axes, routinely conflated and expensive to untangle later:

| Axis | What it versions | Expressed as |
|---|---|---|
| **Subject version** | The thing documented (Python 3.12, Postgres 16) | `compat.targets[].since/until` |
| **Content version** | Our page about it | Git history + `last_verified` |
| **Schema version** | The structure of our data | `schema_version` |

Most pages are **version-spanning**: one page documents an entity across all versions, with
differences expressed in `compat` and inline version notes. Separate per-version pages are
created only when behaviour diverges so much that one page becomes unreadable — a judgement
call, documented per entity.

> **Rationale.** Per-version page trees (the DevDocs/vendor model) multiply maintenance by the
> number of versions and fragment retrieval, so the reader's query matches the wrong version's
> page. Version-spanning pages concentrate maintenance and let the renderer filter. The cost is
> that pages get denser, which the compat component absorbs.

## Lifecycle

`lifecycle` on both entities and pages:

| Value | Meaning | Rendering |
|---|---|---|
| `current` | Actively used and maintained upstream | Normal |
| `maintenance` | Still supported, not receiving features | Subtle note |
| `legacy` | Superseded, still in production use | Banner + migration pointer |
| `historical` | Obsolete; documented for archaeology | Prominent banner, excluded from "recommended" |
| `experimental` | Not yet stable | Warning + stability note |

## Status

`status` governs publication:

| Value | Visible | Indexed | In API | In chunks |
|---|---|---|---|---|
| `draft` | No | No | No | No |
| `review` | Preview only | No | No | No |
| `published` | Yes | Yes | Yes | Yes |
| `deprecated-page` | Yes, with banner | Yes | Yes | Yes |
| `archived` | Yes, at a stable URL | No | Yes | No |

Nothing is ever hard-deleted. Dead links in a reference corpus are a trust failure, and other
people's bookmarks and citations are a commitment we made when we published.

---

*Next: [Search architecture](04-search-architecture.md).*
