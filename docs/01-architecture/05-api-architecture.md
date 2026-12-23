# API architecture

The API is not an afterthought bolted onto a website. It is one of five co-equal projections of
the corpus, and it is the surface through which tools, mirrors and AI systems consume us.

**Design stance:** read-only, unauthenticated, cacheable, versioned, boring.

## Principles

1. **Read-only.** No writes. Contribution happens through Git.
2. **Unauthenticated.** No keys for reads. Rate limiting by IP at the edge, generous limits.
3. **Static where possible.** Most endpoints are pre-generated JSON files served from the CDN.
   Only search and bulk filtering need compute.
4. **Versioned in the path.** `/api/v1/`. A breaking change means `/api/v2/`, with v1 served for
   at least 12 months.
5. **Provenance in every response.** Any payload containing a claim carries its sources,
   verification date and scope. A consumer must never need a second call to decide whether to
   trust what it just received.

## Endpoints

### Pages

```
GET /api/v1/pages/{id}                 full page as structured JSON
GET /api/v1/pages?domain=&type=&...    paginated listing with filters
GET /{domain}/{path}.md                raw Markdown (not under /api, by design)
```

Raw Markdown lives at the content URL plus `.md` rather than under `/api` because that is the
convention retrieval systems and agents increasingly probe for, and meeting an existing
convention beats inventing a better one.

### Entities

```
GET /api/v1/entities/{id}              entity + every page about it
GET /api/v1/entities?topic=&target=    listing
GET /api/v1/entities/{id}/relationships
```

### Compatibility

```
GET /api/v1/compat/{entity-id}         full support matrix
GET /api/v1/compat?target=node&version=18   everything true for a given target+version
```

The second form is the generalisation of caniuse, applied to every ecosystem. It is the single
most valuable machine endpoint we offer, because no other project exposes it.

### Taxonomy

```
GET /api/v1/taxonomy                   full tree
GET /api/v1/taxonomy/{domain}
GET /api/v1/targets                    declared targets + version ordering
```

### Search

```
GET /api/v1/search?q=&domain=&type=&target=&version=
```

The only endpoint requiring compute. Returns results with provenance inline.

### Chunks — the AI surface

```
GET /api/v1/chunks/{page-id}           chunks for a page, with provenance
GET /api/v1/chunks/manifest            full manifest: id, hash, scope, dates
```

The manifest exists so a consumer can determine *what changed* without re-downloading the
corpus: fetch the manifest, diff hashes, fetch only changed chunks. This is what makes keeping
an external index in sync with us cheap, and therefore what makes people actually do it.

### Bulk export

```
GET /api/v1/export/corpus.jsonl.zst    entire corpus, one page per line
GET /api/v1/export/chunks.jsonl.zst    entire chunk corpus
GET /api/v1/export/compat.json         all compat data
GET /api/v1/export/{domain}.jsonl.zst  one domain
```

Served from R2. No egress charge, which is why bulk download can be encouraged rather than
tolerated. Published nightly; `Last-Modified` and a manifest with checksums accompany every
export.

### Coverage and meta

```
GET /api/v1/coverage                   coverage map as data
GET /api/v1/meta                       schema version, counts, build info
GET /api/v1/health
```

## Response shape

Every response:

```json
{
  "schema_version": "1.0.0",
  "generated_at": "2026-12-23T00:00:00Z",
  "data": { },
  "meta": { "licence": "CC-BY-SA-4.0", "attribution": "WEFIK Dev Docs — dev.wefik.in" }
}
```

Every object containing a claim additionally carries:

```json
{
  "provenance": {
    "sources": [{ "type": "spec", "url": "...", "pinned_ref": "ECMA-262 15th ed.", "licence": "..." }],
    "last_verified": "2026-11-02",
    "verified_against": ["node@22.9", "v8@12.4"],
    "confidence": "verified",
    "verified_by": "contributor-handle"
  }
}
```

## Caching

| Endpoint class | Cache-Control | Rationale |
|---|---|---|
| Pages, entities, compat, taxonomy | `public, max-age=3600, stale-while-revalidate=86400` | Changes at deploy cadence |
| Chunk manifest | `public, max-age=300` | Consumers poll it |
| Exports | `public, max-age=86400, immutable` (hashed filenames) | Large, versioned |
| Search | `public, max-age=60` | Query-dependent |
| Health, meta | `no-store` / `max-age=60` | Operational |

## Rate limits

| Class | Limit |
|---|---|
| Static endpoints | None beyond CDN abuse protection |
| Search | 60 req/min/IP |
| Bulk export | 10 req/hour/IP |

If someone needs more, the answer is "mirror the corpus" — which is free, better for them, and
cheaper for us. The bulk export exists precisely so that heavy consumers never need to hammer
the API.

## Errors

Standard HTTP status codes plus a problem object:

```json
{ "error": { "code": "not_found", "message": "No page with id 'languages/python/foo'",
             "hint": "Try /api/v1/search?q=foo" } }
```

`hint` is always actionable. An error that does not tell a machine what to do next is a wasted
round trip.

## MCP server

A Model Context Protocol server exposing the same data as tools, so agents can query the corpus
natively. Specified in [`../05-ai/01-machine-readable-contract.md`](../05-ai/01-machine-readable-contract.md).

## What the API does not do

| Not offered | Why |
|---|---|
| Writes | Git is the write path |
| GraphQL | Adds a query-planning surface for a read-only, pre-generated dataset. Reconsider only on concrete demand |
| Webhooks | Poll the chunk manifest; it is cheap and stateless |
| Per-consumer keys or quotas | Adds an identity system to a public corpus. The bulk export removes the need |
| Server-side rendering of HTML | That is the site |

---

*Next: [Infrastructure](06-infrastructure.md).*
