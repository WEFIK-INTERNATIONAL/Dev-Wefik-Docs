# Infrastructure

## Topology

```
   GitHub (source of truth)
        │  push to main
        ▼
   GitHub Actions ── gates ──► build ──► artefacts
        │                                   │
        ├──► Cloudflare Pages  ◄────────────┤  static site + static API + Pagefind index
        ├──► Cloudflare R2     ◄────────────┤  bulk exports, offline bundles, chunk corpus
        ├──► Cloudflare D1     ◄────────────┤  compat, coverage, prominence tables
        ├──► Typesense/Orama   ◄────────────┤  hosted search index
        └──► Supabase pgvector ◄────────────┘  embeddings (RAG eval only)

   Cloudflare Workers: /api/v1/search, redirects, rate limiting, bulk-export signing
```

Everything on the read path is static and edge-cached. Workers handle only what genuinely needs
compute. There is no origin server, no container, nothing to patch at 3am.

## Components

| Component | Service | Why |
|---|---|---|
| Static site + static API | Cloudflare Pages | Unmetered bandwidth; a corpus designed to be downloaded cannot live behind metered egress |
| Edge compute | Workers | Search proxy, redirects, limits |
| Object storage | R2 | Zero egress fees — decisive for bulk exports |
| Relational | D1 | Compat and coverage queries want SQL; D1 is adequate and co-located |
| Vectors | Supabase `pgvector` | Only for the RAG evaluation harness; not on the read path |
| CI/CD | GitHub Actions | Where the source already is |
| DNS/CDN/WAF | Cloudflare | One platform, one bill |

## Environments

| Env | Trigger | URL | Purpose |
|---|---|---|---|
| **Preview** | Every PR | `pr-{n}.dev-wefik.pages.dev` | Review rendered content before merge |
| **Staging** | Merge to `main` | `staging.dev.wefik.in` | Final gate; export and index verification |
| **Production** | Manual promote | `dev.wefik.in` | Live |

Preview deployments are a content-review tool, not just an engineering nicety. Reviewing MDX
diffs in a text editor misses layout, density and table rendering problems that are obvious on
the rendered page.

## Build

### Pipeline

```
install → typecheck → validate content → build → verify examples
        → a11y audit → budget check → generate projections → deploy → index push → smoke
```

All gates blocking except external link liveness, which runs on a weekly schedule to avoid
third-party flakiness blocking unrelated PRs.

### Build performance — the main technical risk

Astro at ~100k pages is the principal engineering risk in the stack choice. Mitigations, in
order of application:

1. **Content-layer caching** — Astro 5 content layer with a persistent cache keyed on file hash
2. **Incremental builds** — rebuild only changed pages plus their dependents; a dependency graph
   from `related[]` and entity references
3. **Domain-sharded builds** — eleven parallel jobs, one per domain, artefacts merged at deploy.
   Expensive to implement; held until actually needed
4. **Projection generation off the critical path** — chunks, exports and embeddings generated
   in a follow-up job, so the site deploys without waiting for them

| Corpus size | Target cold build | Target incremental |
|---|---|---|
| 1k pages | < 60s | < 10s |
| 10k pages | < 5 min | < 30s |
| 100k pages | < 20 min | < 2 min |

> **Escalation trigger.** If cold build exceeds 20 minutes at any corpus size with mitigations
> 1–4 applied, open an ADR to reconsider the renderer for reference pages. Do not simply accept
> a slow build: build time is the governor on correction latency, which is a Tier 1 metric. A
> 40-minute build means a typo fix takes 40 minutes to reach readers.

## Data stores and their authority

| Store | Authoritative? | Rebuildable? | Backup |
|---|---|---|---|
| Git / GitHub | **Yes** | No | Mirrored to a second remote nightly; monthly cold archive to R2 |
| D1 | No | Yes, from Git | Weekly snapshot, kept 90 days |
| R2 exports | No | Yes | Versioning on; 30-day retention |
| Search index | No | Yes | None needed |
| pgvector | No | Yes | None needed |

Only one row says "Yes". That is the design: **everything else is a cache**. Disaster recovery
for any derived store is "run the build again", and that is a property worth defending against
any feature that would introduce authoritative state outside Git.

## Disaster recovery

| Scenario | Response | RTO |
|---|---|---|
| Bad deploy | Roll back to previous Pages deployment | < 5 min |
| Cloudflare outage | Static mirror on a second host, DNS failover | < 60 min |
| Hosted search down | Automatic fallback to Tier 1 static search | 0 (automatic) |
| D1 loss | Rebuild from Git | < 30 min |
| GitHub unavailable | Site unaffected; authoring pauses | n/a |
| **Repository loss** | Restore from mirror or cold archive | < 4h |

The last row is the only existential one, which is why it gets two independent backups.

## Security posture

- No reader authentication, so no credential surface on reads
- No user-generated content rendered, so no stored-XSS surface
- Strict CSP; no third-party scripts; no external fonts
- Secrets only in GitHub Actions and Cloudflare, never in the repository; secret scanning on
- Dependency review and SBOM generation in CI
- Signed, reproducible exports with published checksums

The security story is short because the attack surface is deliberately small. Preserving that is
a reason to reject features, and [`../../SECURITY.md`](../../SECURITY.md) covers reporting.

## Cost shape

See [`../07-operations/02-cost-model.md`](../07-operations/02-cost-model.md). Summary: static
hosting with unmetered bandwidth and zero-egress object storage means cost scales with *build
minutes and hosted search*, not with traffic. A traffic spike is free; this is what makes an
openly-downloadable corpus financially survivable.

---

*Next: [Performance budget](07-performance-budget.md).*
