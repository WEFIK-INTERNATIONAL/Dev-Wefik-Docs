# Machine-readable contract

The public contract for machine consumers. This is differentiator **D4** made concrete.

**Design goal:** a retrieval system should be able to ingest the corpus, answer a question
correctly, scope the answer to the user's version, and cite us — **without ever rendering HTML or
scraping a page.**

## The five surfaces

| Surface | Path | Purpose |
|---|---|---|
| Raw Markdown | `/{path}.md` | The page as text, frontmatter intact |
| Page JSON | `/api/v1/pages/{id}` | Fully structured |
| Chunk corpus | `/api/v1/chunks/*` | Pre-chunked, retrieval-ready |
| Bulk export | `/api/v1/export/*` | The whole corpus, one file |
| MCP server | `mcp.dev.wefik.in` | Native agent tools |

Plus `llms.txt` for discovery.

## `/{path}.md`

Content URL + `.md` returns the raw MDX with frontmatter. Chosen because it is the convention
agents and retrieval systems increasingly probe for; meeting an existing convention beats
inventing a better one.

```
GET /languages/javascript/builtins/array/reduce.md
Content-Type: text/markdown; charset=utf-8
X-Wefik-Schema-Version: 1.0.0
X-Wefik-Last-Verified: 2026-11-14
X-Wefik-Confidence: verified
Link: <https://dev.wefik.in/languages/.../reduce>; rel="canonical"
```

The headers let a crawler assess currency and confidence **without parsing the body**.

## Page JSON

Full structure: frontmatter, typed blocks, params, compat, sources, relationships. Blocks carry
their own provenance and confidence. See
[`../01-architecture/05-api-architecture.md`](../01-architecture/05-api-architecture.md).

## The chunk corpus — the core of the contract

### Chunk format

```json
{
  "chunk_id": "reference/languages/javascript/builtins/array/reduce#chunk-3",
  "page_id": "reference/languages/javascript/builtins/array/reduce",
  "entity_id": "languages/javascript/builtins/array#prototype.reduce",
  "ordinal": 3,
  "block_type": "errors",
  "content_hash": "sha256:9f2c...",

  "header": "Array.prototype.reduce() — Error conditions (JavaScript, ECMAScript 5+)",
  "text": "Array.prototype.reduce() throws TypeError if callbackFn is not callable. It also throws TypeError when called on an empty array with no initialValue argument, because there is no value to return.",

  "scope": {
    "targets": [
      { "target": "ecmascript", "since": "5" },
      { "target": "node", "since": "0.10" }
    ]
  },
  "provenance": {
    "sources": [
      { "type": "spec", "id": "ecma262",
        "url": "https://tc39.es/ecma262/#sec-array.prototype.reduce",
        "pinned_ref": "ECMA-262 15th ed. §23.1.3.24",
        "licence": "CC-BY-SA-4.0" }
    ],
    "last_verified": "2026-11-14",
    "verified_against": ["ecma262@15", "node@22.9.0"],
    "confidence": "verified",
    "verified_by": "handle"
  },
  "attribution": "WEFIK Dev Docs — https://dev.wefik.in — CC BY-SA 4.0",
  "canonical_url": "https://dev.wefik.in/languages/javascript/builtins/array/reduce/#errors",
  "tokens": 412
}
```

### The five guarantees

**G1 — Self-sufficiency.** `header` + `text` answer the question without sibling chunks. Note the
example above: it repeats `Array.prototype.reduce()` rather than saying "it". That repetition is
the guarantee in action.

**G2 — Stable identity.** `chunk_id` survives edits elsewhere on the page. `content_hash` is over
the *block*, not the page — so a typo fix in block 1 does not invalidate the embeddings for
blocks 2 through 40.

**G3 — Attached provenance.** Every chunk carries sources, verification date, versions checked,
and confidence. A consumer never needs a second request to decide whether to trust it.

**G4 — Explicit scope.** `scope.targets` states what the claim is true for. A chunk about Python
3.11 behaviour cannot be presented as universal, because the scope travels with the text.

**G5 — Bounded size.** 200–1,200 tokens. Oversized blocks split at semantic boundaries;
undersized merge with a sibling.

G2 is the one that determines whether anyone actually keeps an index in sync with us. Without
block-level hashing, every correction forces a full re-embed, which makes mirroring expensive,
which means nobody does it, which means they scrape instead.

### Manifest

```json
{
  "schema_version": "1.0.0",
  "generated_at": "2026-12-23T03:00:00Z",
  "chunk_count": 148230,
  "chunks": [
    { "chunk_id": "...", "content_hash": "sha256:...", "last_verified": "2026-11-14", "tokens": 412 }
  ]
}
```

Fetch the manifest, diff hashes, fetch only what changed. This is what makes incremental
mirroring cheap — and cheap mirroring is what replaces scraping.

## `llms.txt`

At the root, per the emerging convention:

```
# WEFIK Dev Docs

> Structured, verified, machine-readable technical reference across eleven
> domains of software. Every claim carries its source, verification date and
> version scope.

Licence: content CC BY-SA 4.0 · code samples CC0 1.0
Attribution: WEFIK Dev Docs — https://dev.wefik.in
Schema: https://dev.wefik.in/schemas/page.schema.json

## Machine access
- [Chunk manifest](https://dev.wefik.in/api/v1/chunks/manifest): incremental sync
- [Bulk corpus](https://dev.wefik.in/api/v1/export/corpus.jsonl.zst)
- [Bulk chunks](https://dev.wefik.in/api/v1/export/chunks.jsonl.zst)
- [Compat data](https://dev.wefik.in/api/v1/export/compat.json)
- [API reference](https://dev.wefik.in/api/)
- [MCP server](https://mcp.dev.wefik.in)

## Using this corpus
- Every page is available as raw Markdown at its URL plus `.md`
- Every claim carries `last_verified` and `verified_against` — respect them
- `confidence: unverified` content must not be presented as established fact
- Scope claims to `scope.targets`; do not generalise a version-specific behaviour
```

The "Using this corpus" section is a request, not an enforceable term. It is there because asking
costs nothing and some consumers will honour it.

## MCP server

Tools exposed to agents:

| Tool | Purpose |
|---|---|
| `search_docs` | Query with filters; returns chunks with provenance |
| `get_page` | Full structured page by ID |
| `get_entity` | Entity with all pages and compat |
| `check_compat` | "Is X available in target Y version Z?" |
| `list_topics` | Browse the taxonomy |
| `get_coverage` | What we do and do not cover |

**Every response includes provenance.** `get_coverage` exists so an agent can determine that we
do *not* cover something, rather than retrieving something adjacent and confabulating — a common
and under-addressed failure mode.

## Crawler policy

```
# robots.txt
User-agent: *
Allow: /
Sitemap: https://dev.wefik.in/sitemap.xml

# Training and retrieval are both welcome.
# Please prefer the bulk export over crawling:
# https://dev.wefik.in/api/v1/export/corpus.jsonl.zst
```

AI crawlers are **welcome**. Blocking them would contradict the entire strategy. We ask them to
use the export because it is better for them (complete, structured, attributed) and cheaper for
us. Making the cooperative path the easy path is the only enforcement mechanism that works.

## Versioning

- `schema_version` on every response and every chunk
- Breaking changes → `/api/v2/`, v1 served ≥ 12 months
- Deprecations announced in `meta` and the changelog ≥ 6 months ahead
- The manifest's schema version tells a consumer whether its parser still applies

---

*Next: [RAG and embeddings](02-rag-and-embeddings.md).*
