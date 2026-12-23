# Build and deploy

## Pipeline

```
┌─ install ─────────── pnpm install --frozen-lockfile
├─ typecheck ───────── tsc --noEmit
├─ lint ────────────── eslint + stylelint
├─ validate:content ── wefik validate            [BLOCKING]
├─ validate:taxonomy ─ wefik taxonomy check      [BLOCKING]
├─ validate:sources ── wefik sources check       [BLOCKING]
├─ validate:licence ── wefik licence check       [BLOCKING]
├─ test ───────────────unit + integration
├─ build ───────────── astro build               [BLOCKING]
├─ verify:examples ─── wefik verify:examples     [BLOCKING]
├─ a11y ───────────────axe on page-type fixtures [BLOCKING]
├─ budget ──────────── wefik budget              [BLOCKING]
├─ links:internal ──── wefik links --internal    [BLOCKING]
├─ projections ─────── chunks, exports, compat, bundles
├─ deploy ──────────── Cloudflare Pages
├─ index ───────────── push hosted search index
└─ smoke ───────────── scripted lookup task set against the deployment
```

External link liveness runs weekly on a schedule, not per-PR — third-party flakiness must not
block unrelated work. Dead external links open an issue.

## Blocking gates

| Gate | Fails on |
|---|---|
| `validate:content` | Any frontmatter or block schema violation |
| `validate:taxonomy` | Unknown topic, tag, target, or a broken `related[]` reference |
| `validate:sources` | A `sources[].id` not in the registry; a missing `pinned_ref` |
| `validate:licence` | Mode D citation; missing attribution; blocked dependency licence |
| `verify:examples` | A `verify=run` example that fails; `verify=none` without a reason |
| `a11y` | Any axe violation at serious or critical |
| `budget` | Any hard performance-budget breach |
| `links:internal` | Any internal link resolving to nothing |
| `smoke` | A lookup task failing against the live deployment |

**No gate may be disabled to make a build pass.** Fix the content or fix the code. A gate that is
routinely skipped is a gate that will be absent exactly when it matters.

## Deployment

| Env | Trigger | URL |
|---|---|---|
| Preview | PR open/update | `pr-{n}.dev-wefik.pages.dev` |
| Staging | Merge to `main` | `staging.dev.wefik.in` |
| Production | Manual promotion | `dev.wefik.in` |

Production promotion is manual and requires: staging smoke passing, no anti-metric breach, and
projections generated successfully.

### Rollback

Cloudflare Pages keeps prior deployments. Rollback is a single action, under five minutes. The
runbook is in `tooling/runbooks/rollback.md`.

Roll back first, diagnose second. A bad deployment serving readers is doing damage while you read
logs.

## Projections

Generated after the site build, as a separate job so a slow projection does not delay a content
fix reaching readers:

| Projection | Output | Cadence |
|---|---|---|
| Chunk corpus | R2 + manifest | Every deploy |
| Bulk exports | R2, compressed, checksummed | Nightly |
| Domain bundles | R2 | Nightly |
| Compat tables | D1 | Every deploy |
| Coverage data | D1 + `/coverage` | Every deploy |
| Search index | Typesense/Orama | Every deploy |
| Embeddings | pgvector | Nightly, changed blocks only |

## Build performance

Targets and the escalation trigger are in
[`../01-architecture/06-infrastructure.md`](../01-architecture/06-infrastructure.md). Build
duration is tracked per deploy and reported, because **build time governs correction latency**,
which is a Tier 1 metric. A 40-minute build means a typo fix takes 40 minutes to reach a reader.

## Secrets

| Secret | Where |
|---|---|
| Cloudflare API token | GitHub Actions secrets |
| Search admin key | GitHub Actions secrets |
| Supabase service key | GitHub Actions secrets |

- Never in the repository. Secret scanning enabled
- Rotated quarterly, and immediately on any suspected exposure
- Build jobs get only the secrets they need; projection jobs do not get the deploy token

## Release cadence

- **Content**: continuously, on merge
- **Site code**: as needed, with a changelog entry
- **Schema**: versioned, announced ≥ 6 months before any breaking change
- **API**: `v1` stable; `v2` would run alongside for ≥ 12 months

## Runbooks

In `tooling/runbooks/`: rollback, failed deployment, search index corruption, export regeneration,
D1 restore, S1 content unpublish.

The **S1 content unpublish** runbook is the one most likely to be needed under pressure, and the
one where improvisation is most expensive. It is written and rehearsed at each phase gate.

---

*Next: [Observability](01-observability.md).*
