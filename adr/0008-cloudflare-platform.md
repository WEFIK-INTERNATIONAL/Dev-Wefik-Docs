# ADR-0008: Cloudflare as the hosting platform

- **Status:** accepted
- **Date:** 2026-12-23
- **Deciders:** wefik-planning

## Context

The corpus is **designed to be downloaded in bulk** — that is the distribution strategy and the
insurance policy. Metered egress would make our own strategy the thing that bankrupts us. We also
want no origin server, no containers, and no database on the read path.

## Decision

> **Cloudflare Pages** for static hosting, **Workers** for the search proxy and redirects, **R2**
> for bulk exports and offline bundles, **D1** for compat and coverage tables. Supabase
> (`pgvector`) is retained for embeddings, which are not on the read path.

## Consequences

### Positive
- Unmetered bandwidth on static assets: a traffic spike costs nothing
- **R2 has no egress fee**, so bulk download can be actively encouraged rather than tolerated
- One platform, one account, one bill; generous free tiers at our query volumes
- Cost scales with build minutes and hosted search, not with traffic — see
  `docs/07-operations/02-cost-model.md`

### Negative
- **A single Pages project cannot hold the corpus.** Verified 2026-12-23: 20,000 files per site on
  Free, 100,000 on paid, against at least three files per page. The Free plan is exhausted at
  ~6,600 pages and the paid ceiling at ~33,000 — both below the Phase 3 target. **Domain-sharded
  deployment across Workers is therefore mandatory from Phase 2, not optional.** This was missed in
  the original version of this ADR, which treated hosting as a solved problem because it was cheap
- The 20-minute Pages build timeout is a hard ceiling, and 500 builds/month on Free is below the
  cost model's own commit-rate assumption
- Vendor concentration: hosting, CDN, compute, storage and SQL in one provider
- D1 has real size and query limits; it is adequate for compat and coverage, not for embeddings
- Workers have a different runtime from Node, which constrains what the API layer can use

### Neutral
- Cloudflare is already a connected service for this project

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Vercel / Netlify** | Excellent DX, metered bandwidth. Directly penalises bulk download |
| **S3 + CloudFront** | Egress fees on exports; more infrastructure to assemble and operate |
| **GitHub Pages** | No edge compute, no object storage, size limits |
| **Self-hosted** | An origin to operate, patch and scale — the thing this architecture exists to avoid |

## Reversal

**Low.** Static output is portable by construction, and nothing on the read path uses a proprietary
runtime. Workers code is a small surface. This is deliberate: the architecture keeps the hosting
decision cheap to reverse precisely because vendor concentration is the main downside.

## Trigger for revisiting

- A pricing or policy change affecting unmetered bandwidth or zero-egress object storage. Either
  would undermine the reason this was chosen.
- The file-count ceiling moving, in either direction. It is the binding constraint on topology, and
  it has already moved once: paid plans went from 20,000 to 100,000 files on 2026-01-23.
- Eleven domain shards approaching the 500-Workers-per-account ceiling — not a near-term risk, but
  it is the limit that would end the sharding strategy.
