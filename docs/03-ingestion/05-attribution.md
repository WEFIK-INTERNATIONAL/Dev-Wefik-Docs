# Attribution

Attribution is both a legal obligation and a trust feature. It is the mechanism by which the
corpus becomes *citable* — and a corpus that cannot be cited cannot become ground truth.

## Principle

> **Attribution travels with the content, into every projection, forever.**

A reader who downloads a bundle, queries the API, or receives a chunk inside an AI answer must be
able to see where the knowledge came from. Attribution that exists only on the rendered website
fails the moment anyone uses the corpus the way we are encouraging them to use it.

## Where attribution appears

| Surface | Form |
|---|---|
| Rendered page | "Sources" section, end of page, always visible, never collapsed by default |
| Page JSON | `provenance.sources[]` with full attribution text |
| Chunk | `provenance` object on every chunk |
| Bundle | `ATTRIBUTION.txt` at the bundle root, plus per-page provenance |
| Bulk export | `attribution.json` in the manifest, plus per-record provenance |
| Search results | Source count and verification badge; full list on the page |
| MCP tool responses | `provenance` on every returned document |

**CI verifies attribution presence in every one of these surfaces.** The bundle check matters
most, because bundles travel furthest from our control.

## Rendered format

```
Sources

  ECMAScript Language Specification — ECMA-262 15th edition, §23.1.3.24
  Ecma International · CC BY-SA 4.0 · accessed 2026-11-14

  V8 source — src/builtins/array-reduce.tq @ 12.4.1
  The V8 project · BSD-3-Clause · accessed 2026-11-14

Verified 2026-11-14 against ecma262@15, node@22.9.0, v8@12.4 by @handle
```

Every element is load-bearing: the pinned reference makes the claim checkable, the licence makes
reuse assessable, the access date makes staleness visible, and the verification line makes
accountability explicit.

## Attribution text

Comes from [`sources/registry.yaml`](../../sources/registry.yaml), never hand-written per page.
One canonical string per source, so it cannot drift across thousands of pages and so a required
wording change is one edit rather than a corpus-wide find-and-replace.

```yaml
  mdn:
    attribution_required: true
    attribution_text: >
      Portions of this content are adapted from MDN Web Docs by Mozilla
      Contributors, licensed under CC BY-SA 2.5 or later.
    attribution_url: "https://developer.mozilla.org/"
```

## Share-alike propagation

Where a source is share-alike, the obligation propagates:

- The page carries a notice naming the share-alike source
- Adapted code samples carry `sample_licence` overriding the page default of CC0
- The bundle and export manifests record the share-alike obligation per page
- The licence field in the API reflects the *effective* licence, not the default

**The effective-licence computation is tooling's job, not an author's.** An author records the
source; the build computes what licence the resulting page carries. Asking authors to reason
about licence composition across sources is asking for errors.

## How we want to be attributed

Reciprocally, we publish our own requirement — in `LICENSE-CONTENT`, in the API `meta` block and
at `/attribution`:

```
WEFIK Dev Docs — https://dev.wefik.in
Licensed under CC BY-SA 4.0. Code samples under CC0 1.0 except where noted.
```

For AI systems specifically, `llms.txt` and the chunk provenance carry a machine-readable
attribution string, so a system that wants to cite us correctly can do so without parsing HTML.
Making correct attribution the *easy* path is the only approach that scales — see
[`../05-ai/01-machine-readable-contract.md`](../05-ai/01-machine-readable-contract.md).

## Contributor attribution

Contributors are credited in `contributors[]` with their role, rendered on the page and in the
API. Roles: `author`, `reviewer`, `verifier`, `translator`.

Contributors may use a handle rather than a legal name. **No email addresses or other personal
details are ever published in page metadata** — the handle is the public identifier, and
anything more is the contributor's to share, not ours.

## Audit

```
GET /api/v1/sources/{id}/pages
```

Answers "which pages depend on this source" in one request. Used when a licence changes, a source
goes offline, or a rights holder gets in touch. Without it, the answer requires a corpus-wide
search and a lot of judgement; with it, the response to a licence change is bounded and fast.

---

*Ingestion section complete. Next: [Design principles](../04-design/00-design-principles.md).*
