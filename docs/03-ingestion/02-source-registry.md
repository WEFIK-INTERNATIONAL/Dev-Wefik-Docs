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
    type: spec
    licence: "CC-BY-SA-4.0"          # SPDX, or 'proprietary'
    licence_url: "https://tc39.es/ecma262/#sec-copyright-and-software-license"
    mode: A                           # A | B | C | D
    permitted_use: [adapt, quote, data]
    attribution_required: false
    attribution_text: null
    share_alike: false
    pinning:
      strategy: edition               # edition | commit | release | date | section
      current: "15th edition (2024)"
    verified_by: "handle"
    verified_on: "2026-12-01"
    notes: >
      Normative source for JavaScript language semantics. Facts freely
      extractable under Mode A. Living standard — pin to edition and section.
```

## Required fields

| Field | Why |
|---|---|
| `licence` | SPDX identifier, or `proprietary`. **Never blank, never "unknown"** |
| `mode` | A, B, C or D — determines what may be done with it |
| `permitted_use` | `adapt` · `quote` · `data` · `reference-only` |
| `attribution_required` | Drives the CI attribution check |
| `attribution_text` | Exact text to render. Required if `attribution_required: true` |
| `share_alike` | Drives the sample-licence consistency check |
| `pinning.strategy` | How a citation to this source is made durable |
| `verified_by` / `verified_on` | A human checked the licence, and when |

`verified_by` is a human handle, always. **Licence determination is not automatable** — a
`LICENSE` file at a repository root frequently does not govern the documentation in `docs/`, and
no tool reliably catches that.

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
    licence: "proprietary"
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
