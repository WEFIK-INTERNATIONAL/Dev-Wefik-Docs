# Observability

What we measure, and the firm limits on what we collect about readers.

## Privacy position, stated first

> **Reading is anonymous.** No accounts for reading, no cookies, no cross-site tracking, no
> behavioural profiles, no third-party analytics scripts.

This is not a compliance posture. A reference that profiles its readers is a reference developers
route around, and "what someone looked up" is genuinely sensitive — it reveals what they are
building, what they do not know, and often what their employer is working on.

## What we collect

### Aggregate page analytics
Cookieless, self-hosted, no fingerprinting.

- Page path, referrer host (not full URL), country, device class
- Aggregated at collection; no per-visitor records retained
- No IP storage beyond the request
- Retention: 13 months aggregated

### Search queries
Anonymous, aggregated.

- Query text, result count, whether a result was opened
- **No session linkage**, so query sequences cannot be reconstructed
- Used for: zero-result gap analysis, ranking quality, coverage prioritisation

Search queries are the single most valuable content-prioritisation signal available, and the most
sensitive thing we touch. Session linkage is where that becomes a profile, so it is never recorded.

### Field performance (RUM)
LCP, CLS, INP, TTFB. Sampled, cookieless, aggregated by page type.

### API and infrastructure
Request counts by endpoint, status codes, latency percentiles, cache hit ratio, export download
counts, build duration, error rates.

## What we never collect

| Never | Why |
|---|---|
| Reader identity | No accounts for reading |
| Cookies of any kind | No need; no banner either |
| Full referrer URLs | Can contain private context |
| Session or visitor IDs | Enables profiling |
| Scroll depth, heatmaps, session replay | Surveillance dressed as UX research |
| Third-party analytics | Payload and data sharing |
| IP addresses at rest | Identifying |

## Corpus metrics

Generated from the corpus on every build, not collected from readers:

| Metric | Published |
|---|---|
| Pages by status, type, domain | `/coverage` |
| Reference-grade count per topic | `/coverage` |
| Verification freshness distribution | `/coverage` |
| Staleness breaches | Dashboard + issues |
| Unsourced normative claims | 0, hard gate |
| Broken source links | Weekly check |
| Example verify-mode distribution | Dashboard |
| Correction counts and latency | `/changelog` |

## Alerting

| Condition | Severity | Response |
|---|---|---|
| Production deploy failed | High | Investigate immediately |
| Site unreachable | Critical | Rollback / failover |
| Error rate > 1% | High | Investigate |
| Build time > 20 min | Medium | Escalation trigger — see infrastructure |
| Staleness breaches > 10% | Medium | Re-verification sprint |
| Any anti-metric breach | High | **Blocks the next phase gate** |
| Search index stale > 1h | Low | Re-push |
| Export generation failed | Medium | Regenerate |

## Public dashboard

At `/status` and `/coverage`, rebuilt on every deploy:

- Coverage by domain and tranche, with denominators
- Verification freshness
- Correction counts and median latency
- Build and deploy status
- API availability
- Known issues

**Publishing the unflattering numbers is the point.** A project whose stated differentiator is
honesty about gaps cannot have a private dashboard where the real numbers live.

## Review cadence

| Cadence | Review |
|---|---|
| Per deploy | Gates, budgets, build time |
| Weekly | Zero-result queries, broken links, staleness |
| Monthly | Tier 1 metrics, anti-metrics, field performance |
| Per phase gate | Everything, plus manual accessibility and offline testing |

---

*Next: [Cost model](02-cost-model.md).*
