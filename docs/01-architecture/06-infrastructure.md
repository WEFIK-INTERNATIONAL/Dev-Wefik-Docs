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
   The build can do this since Phase 0 ([how](../../tooling/README.md#building-in-parts)). CI builds in
   one piece until that gets slow
4. **Projection generation off the critical path** — chunks, exports and embeddings generated
   in a follow-up job, so the site deploys without waiting for them

| Corpus size | Target cold build | Target incremental |
|---|---|---|
| 1k pages | < 60s | < 10s |
| 10k pages | < 4 min | < 30s |
| 100k pages | < 12 min per shard | < 2 min |

> **Escalation trigger.** Open an ADR to reconsider the renderer when **either** cold build
> exceeds 12 minutes for a single shard with mitigations 1–4 applied, **or** peak build RSS
> exceeds 6 GB. Two conditions, not one: at ~100k MDX pages the binding constraint is Node heap,
> not wall-clock. A build that runs out of memory does not take 21 minutes — it dies at minute 14
> with a heap error, and a time-only trigger never fires on a memory failure.
>
> Build time is the governor on correction latency, which is a Tier 1 metric. A 40-minute build
> means a typo fix takes 40 minutes to reach readers.
>
> **Phase 1 deliverable:** measure wall-clock *and* peak RSS at 2,000 pages and extrapolate. The
> extrapolation is what tells us whether sharding is needed at Phase 2 or Phase 3; guessing is
> what makes it an emergency.

### Platform ceilings — verified, and they bind before performance does

**Verified against Cloudflare's documentation on 2026-12-23.** These are hard product limits, not
performance targets, and they are reached long before any build gets slow:

| Limit | Free | Paid | Source |
|---|---|---|---|
| **Files per Pages site** | **20,000** | **100,000** | [Pages limits](https://developers.cloudflare.com/pages/platform/limits/#files) |
| Pages build timeout | 20 min | 20 min | [Pages limits](https://developers.cloudflare.com/pages/platform/limits/#builds) |
| Builds per month | 500 | 5,000 (Pro) | [Pages limits](https://developers.cloudflare.com/pages/platform/limits/#builds) |
| Projects per account | 100 | 100 | [Pages limits](https://developers.cloudflare.com/pages/platform/limits/#projects) |
| Static-asset files per Worker version | 20,000 | **100,000** | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Workers per account | 100 | **500** | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/#number-of-workers) |

The paid 100,000-file tier requires `PAGES_WRANGLER_MAJOR_VERSION=4` in project settings.

**Why this governs the architecture.** Each page emits at least three files — `index.html`,
`/{path}.md` and `/api/v1/pages/{id}` — before Pagefind fragments and chunk JSON. So:

| Corpus | Files at 3× | Against the ceiling |
|---|---|---|
| 6,600 pages | ~20,000 | **Free plan exhausted** |
| 15,000 pages | ~45,000 | over Free; fits paid |
| 33,000 pages | ~100,000 | **paid ceiling exhausted** |
| 150,000 pages | ~450,000 | **4.5× over the paid ceiling** |

A single Pages project cannot serve the Phase 3 corpus, let alone Phase 4. **Domain-sharded
deployment is therefore structural, not a contingency** — one Worker per domain, each under the
100,000-file limit, with up to 500 Workers available on a paid account. Eleven domains against a
500-Worker ceiling leaves ample headroom, and sharding is the same mechanism that fixes the build
time and memory problem above. Plan it once, for both.

Two consequences to accept now rather than discover later:

- **The 20-minute build timeout is a ceiling, not a warning line.** Any per-shard target at or
  near 20 minutes has zero margin. Build in GitHub Actions and deploy by Direct Upload if a shard
  approaches it.
- **500 builds/month on Free is below the cost model's own assumption** of ~20 commits a day
  (~600/month), before preview deployments. Pro is required from the moment CI is real, not when
  traffic arrives.

**`wefik budget` must assert file count per shard**, so this ceiling is hit in CI at a known page
count rather than in production on a deploy.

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
