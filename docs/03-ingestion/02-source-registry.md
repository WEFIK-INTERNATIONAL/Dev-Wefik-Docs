# Source registry

[`sources/registry.yaml`](../../sources/registry.yaml) is the machine-readable record of every
external source the corpus may draw on. It is a **gate**: CI rejects any `sources[].id` in page
frontmatter that does not resolve here.

## Entry format

```yaml
sources:
  ecma262:
    name: "ECMAScript Language Specification"
    publisher: "Ecma International / TC39"
    url: "https://tc39.es/ecma262/"
    licence_url: "https://tc39.es/ecma262/#sec-copyright-and-software-license"
    type: spec
    licence_claimed: "CC-BY-SA-4.0"   # what we believe, pending review
    licence_verified: false           # BLOCKING until a human sets this
    verified_by: null                 # handle of the human who checked
    verified_on: null                 # date they checked
    mode: A                           # A | B | C | D
    permitted_use: [adapt, quote, data]
    attribution_required: null
    attribution_text: null
    share_alike: null
    pinning:
      strategy: edition               # edition | commit | release | date | section
      current: "15th edition (2024)"
    notes: >
      Intended normative source for JavaScript language semantics. Living
      standard — pin to edition and section. REVIEWER: confirm the current
      copyright and software licence section before first citation.
```

## `licence_claimed` versus `licence_verified`

The two fields are deliberately separate, and the distinction is the whole point of the registry.

| Field | Means |
|---|---|
| `licence_claimed` | What we believe the licence is, written from public knowledge. **Not evidence.** |
| `licence_verified` | A human opened the actual licence page, read the terms, and signed |

`wefik sources check` treats any entry with `licence_verified: false` as **blocked**: no page may
cite it. This is why the registry ships as a seed template with every entry unverified — a
plausible-looking licence field is exactly the kind of unverified claim this project exists to
refuse, and applying that standard to our own metadata is not optional.

The three fields that stay `null` until verification — `attribution_required`,
`attribution_text`, `share_alike` — are the ones that generate legal obligations. Guessing them
is worse than leaving them empty, because a guessed `attribution_required: false` silently
suppresses a notice we were required to render.

## Required fields

| Field | Why |
|---|---|
| `licence_claimed` | SPDX identifier, or `proprietary`. **Never blank, never "unknown"** |
| `licence_verified` | `false` until a human has read the actual terms. Blocks citation while false |
| `mode` | A, B, C or D — determines what may be done with it |
| `permitted_use` | `adapt` · `quote` · `data` · `reference-only` |
| `attribution_required` | Drives the CI attribution check. `null` until verified |
| `attribution_text` | Exact text to render. Required if `attribution_required: true` |
| `share_alike` | Drives the sample-licence consistency check. `null` until verified |
| `pinning.strategy` | How a citation to this source is made durable |
| `verified_by` / `verified_on` | Which human checked the licence, and when |

`verified_by` is a human handle, always, and it is never pre-filled. **Licence determination is
not automatable** — a `LICENSE` file at a repository root frequently does not govern the
documentation in `docs/`, and no tool reliably catches that. An agent may draft a registry entry;
only a person may set `licence_verified: true`.

## Pinning strategies

A citation that is not pinned decays. The URL still resolves, the content behind it has changed,
and the claim it supported is now unsupported with no signal.

| Strategy | Used for | Pin looks like |
|---|---|---|
| `edition` | Versioned specs | "ECMA-262 15th ed. §23.1.3.24" |
| `commit` | Source code | `github.com/org/repo/blob/<sha>/path#L120` |
| `release` | Release notes | "v22.9.0 changelog" |
| `date` | Living documents with no version | "accessed 2026-11-14" + archive snapshot |
| `section` | Stable structured docs | "RFC 9110 §9.3.1" |

For `date`-pinned sources, the ingestion tooling also records an archive snapshot URL where one
can be created, so the evidence survives the source changing.

## Mode D entries

Reference-only sources are **listed explicitly**, with their mode, so that the guard can reject
them and so the project's position is documented rather than folklore:

```yaml
  w3schools:
    name: "W3Schools"
    url: "https://www.w3schools.com/"
    type: vendor-doc
    licence_claimed: "proprietary"
    licence_verified: false
    mode: D
    permitted_use: [reference-only]
    attribution_required: false
    share_alike: false
    notes: >
      Proprietary. Consulted only to understand scope and beginner
      expectations. No text, structure, examples or close paraphrase may
      be used. CI rejects any page citing this as a source.
```

Listing a source we refuse to use may look odd. It is deliberate: it means the refusal is
enforced by a gate rather than remembered by a person, and a future contributor who wonders why
finds the answer in the registry.

## Lifecycle

| Event | Action |
|---|---|
| New source proposed | PR adding a registry entry, with a human licence verification |
| Licence changes upstream | Registry updated; **every page citing it audited** |
| Source goes offline | Entry retained; archive link added; affected pages flagged |
| Source becomes proprietary | Mode changed to D; derived content audited and re-authored |
| Annual review | Every entry's licence re-verified; `verified_on` refreshed |

The annual re-verification exists because upstream licences do change, and a source that was
open when we ingested it does not stay open by promise. The audit trail is what makes the
response bounded rather than archaeological.

## Querying

The registry is published as data:

```
GET /api/v1/sources            every source, licence and obligation
GET /api/v1/sources/{id}
GET /api/v1/sources/{id}/pages pages citing this source
```

The last endpoint is the audit tool. When a licence changes, it answers "what do we have to fix"
in one request instead of a corpus-wide grep.

---

*Next: [Pipeline spec](03-pipeline-spec.md).*
