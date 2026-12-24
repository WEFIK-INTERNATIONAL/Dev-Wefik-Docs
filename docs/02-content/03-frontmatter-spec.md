# Frontmatter specification

The exact contract every page obeys. Machine-enforced by
[`../../schemas/page.schema.json`](../../schemas/page.schema.json) and by the Zod schema in
Astro's content layer. **An invalid page fails the build.**

This is a **public interface**. Changes require an ADR — our own API, bundle consumers and
third-party AI systems depend on it.

## Complete example

```yaml
---
# ─── Identity ──────────────────────────────────────────────────────────
schema_version: "1.0.0"
id: "reference/languages/javascript/builtins/array/reduce"
type: reference
title: "Array.prototype.reduce()"
summary: >
  Calls a reducer function on each element of an array, accumulating the
  results into a single value.
slug: "reduce"

# ─── Taxonomy ──────────────────────────────────────────────────────────
domain: languages
topic: "javascript/builtins/array"
entities:
  - "languages/javascript/builtins/array#prototype.reduce"
tags:
  - "paradigm:functional"
  - "task:aggregation"
difficulty: working

# ─── Lifecycle & status ────────────────────────────────────────────────
lifecycle: current
status: published

# ─── Verification ──────────────────────────────────────────────────────
last_verified: "2026-11-14"
verified_against:
  - "ecma262@15"
  - "node@22.9.0"
  - "v8@12.4"
verified_by: "handle"
confidence: verified

# ─── Provenance ────────────────────────────────────────────────────────
sources:
  - type: spec
    id: "ecma262"
    url: "https://tc39.es/ecma262/#sec-array.prototype.reduce"
    pinned_ref: "ECMA-262 15th edition, §23.1.3.24"
    accessed: "2026-11-14"
  - type: source-code
    id: "v8"
    url: "https://github.com/v8/v8/blob/12.4.1/src/builtins/array-reduce.tq"
    pinned_ref: "12.4.1"
    accessed: "2026-11-14"

# ─── Compatibility ─────────────────────────────────────────────────────
compat:
  targets:
    - target: ecmascript
      since: "5"
    - target: node
      since: "0.10"
    - target: deno
      since: "1.0"
    - target: bun
      since: "0.1"
    - target: chrome
      since: "3"
    - target: firefox
      since: "3"
    - target: safari
      since: "4"

# ─── Relationships ─────────────────────────────────────────────────────
related:
  - relation: alternative_to
    target: "languages/javascript/builtins/array#prototype.reduceRight"
  - relation: see_also
    target: "languages/javascript/builtins/array#prototype.map"
  - relation: equivalent_in
    target: "languages/python/builtins#functools.reduce"

# ─── Authorship ────────────────────────────────────────────────────────
contributors:
  - handle: "handle"
    role: author
  - handle: "reviewer-handle"
    role: reviewer
created: "2026-11-10"
updated: "2026-11-14"
---
```

## Field reference

### Identity

| Field | Type | Required | Notes |
|---|---|---|---|
| `schema_version` | semver string | ✅ | Schema this page conforms to |
| `id` | string | ✅ | `{type}/{domain}/{topic}/{slug}`. **Immutable** |
| `type` | enum | ✅ | `reference` · `concept` · `guide` · `tutorial` · `recipe` · `cheatsheet` |
| `title` | string | ✅ | Exact upstream spelling for entities. ≤ 80 chars |
| `summary` | string | ✅ | One sentence, 10–240 chars. Used in search, API, chunk headers |
| `slug` | string | ✅ | URL segment. Lowercase, hyphenated. **Immutable** |

`id` and `slug` are immutable because they are public identifiers. A change requires a redirect
entry and an ADR.

### Taxonomy

| Field | Type | Required | Notes |
|---|---|---|---|
| `domain` | enum | ✅ | One of eleven |
| `topic` | string | ✅ | Slash path; must exist in `taxonomy/topics.yaml` |
| `entities` | string[] | reference: ✅ | Entity IDs this page documents |
| `tags` | string[] | — | Must exist in `taxonomy/tags.yaml` |
| `difficulty` | enum | ✅ | `foundational` · `working` · `deep` · `specialist` |

### Lifecycle and status

| Field | Type | Required | Notes |
|---|---|---|---|
| `lifecycle` | enum | ✅ | `current` · `maintenance` · `legacy` · `historical` · `experimental` |
| `status` | enum | ✅ | `draft` · `review` · `published` · `deprecated-page` · `archived` |
| `superseded_by` | id | if `deprecated-page` | Page that replaces this |

### Verification — the critical block

| Field | Type | Required | Notes |
|---|---|---|---|
| `last_verified` | date | published: ✅ | ISO date. **Rendered on the page** |
| `verified_against` | string[] | published: ✅ | `target@version`. What was actually checked |
| `verified_by` | handle | published: ✅ | Must differ from sole author where possible |
| `confidence` | enum | ✅ | `verified` · `inferred` · `unverified` |

**`confidence` semantics:**

| Value | Meaning |
|---|---|
| `verified` | Every normative claim checked against a primary source by `verified_by` |
| `inferred` | Derived from reliable sources but not directly confirmed against a primary source |
| `unverified` | Written but unchecked. Renders a prominent banner. Excluded from top search results |

Block-level `confidence` overrides page-level for that block. Page-level is the *minimum* across
blocks — a page is only as verified as its least-verified normative block.

### Provenance

`sources[]`, each entry:

| Field | Type | Required | Notes |
|---|---|---|---|
| `type` | enum | ✅ | `spec` · `rfc` · `source-code` · `release-notes` · `vendor-doc` · `openly-licensed-corpus` · `standard` |
| `id` | string | ✅ | Must resolve in `sources/registry.yaml` |
| `url` | url | ✅ | Direct link |
| `pinned_ref` | string | ✅ | Spec section, RFC number, commit SHA, release tag |
| `accessed` | date | ✅ | When it was read |
| `attribution` | string | if licence requires | Rendered text; from the registry |
| `quote` | string | — | Short quotation, where the licence permits |

**`pinned_ref` is required and is the field most often skipped.** "I read the docs" is not
provenance; "ECMA-262 15th ed. §23.1.3.24" is. A URL alone rots — the page it points at changes
and the claim silently becomes unsupported.

### Compatibility

See [`06-versioning-and-compat.md`](06-versioning-and-compat.md). Each `compat.targets[]` entry:

| Field | Type | Required |
|---|---|---|
| `target` | string | ✅ — must exist in `taxonomy/targets.yaml` |
| `since` | version \| `null` | ✅ — `null` = never supported |
| `until` | version \| `null` | — — removal version |
| `partial` | boolean | — |
| `flags` | string[] | — — required flags/feature gates |
| `prefix` | string | — — required vendor prefix |
| `notes` | string | — |
| `source` | source id | — — overrides page-level source for this row |
| `verified_against` | version | — — what this row was checked against |

### Relationships

`related[]`: `{ relation, target, note? }` where `relation` is from the closed vocabulary in
[`../01-architecture/03-data-model.md`](../01-architecture/03-data-model.md) and `target` is an
entity or page ID that must resolve.

### Authorship

| Field | Type | Required |
|---|---|---|
| `contributors[]` | `{handle, role}` | ✅ — role: `author` · `reviewer` · `verifier` · `translator` |
| `created` | date | ✅ |
| `updated` | date | ✅ — maintained by tooling |

### Type-specific fields

| Type | Additional required |
|---|---|
| `tutorial` | `prerequisites[]`, `outcomes[]`, `estimated_minutes` |
| `guide` | `prerequisites[]`, `task` |
| `cheatsheet` | `covers[]` — entity IDs summarised |
| `recipe` | `question` — the natural-language question answered |
| `concept` | `misconceptions[]` — at least one |

## Validation rules

Enforced in CI. Each has a stable error code so failures are actionable.

| Code | Rule |
|---|---|
| `FM001` | Every required field present for the declared `type` |
| `FM002` | `status: published` requires `last_verified`, `verified_against`, `verified_by` |
| `FM003` | Every `sources[].id` resolves in `sources/registry.yaml` |
| `FM004` | Every `sources[]` entry has a `pinned_ref` |
| `FM005` | Every `tags[]` entry exists in `taxonomy/tags.yaml` |
| `FM006` | `topic` exists in `taxonomy/topics.yaml` |
| `FM007` | Every `compat.targets[].target` exists in `taxonomy/targets.yaml` |
| `FM008` | Version strings valid under the target's declared scheme |
| `FM009` | Every `related[].target` resolves to an existing page or entity |
| `FM010` | `id` matches `{type}/{domain}/{topic}/{slug}` |
| `FM011` | `status: published` + normative blocks ⇒ ≥ 1 `sources[]` entry |
| `FM012` | `last_verified` not in the future, not before `created` |
| `FM013` | `confidence: verified` requires `verified_by` ≠ sole author, where contributors > 1 |
| `FM014` | `deprecated-page` requires `superseded_by` |
| `FM015` | `summary` within 10–240 characters |
| `FM016` | Licence obligations for all cited sources satisfied (attribution present where required) |

## Evolution

| Change | Allowed in a minor schema version? |
|---|---|
| Add an optional field | ✅ |
| Add an enum value | ✅ |
| Make an optional field required | ❌ major |
| Remove a field | ❌ major |
| Change field semantics | ❌ major |
| Tighten validation | ❌ major |

The API advertises its served `schema_version`; consumers pin against it.

---

*Next: [Style guide](04-style-guide.md).*
