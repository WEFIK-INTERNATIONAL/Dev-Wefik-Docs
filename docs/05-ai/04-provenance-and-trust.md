# Provenance and trust

Trust is the product. Everything else is distribution.

A reference earns authority slowly and loses it instantly. One confidently-worded wrong answer
about authentication or cryptography costs more than a thousand missing pages earn. This document
states the trust model and the mechanisms that enforce it.

## The trust chain

```
primary source → pinned citation → human verification → dated publication
        → provenance on every projection → correction path
```

Break any link and the chain provides no assurance. The mechanisms below each defend one link.

## The four questions a reader may always ask

Every page, chunk and API response must answer these. If any cannot be answered, the content is
not publishable.

| Question | Answered by |
|---|---|
| **Where did this come from?** | `sources[]` with `pinned_ref` |
| **When was it last checked?** | `last_verified` |
| **What was it checked against?** | `verified_against` |
| **How sure are you?** | `confidence`, per block |

## Confidence levels

| Level | Means | Renders as |
|---|---|---|
| `verified` | Every normative claim checked against a primary source by a human who is not the sole author | Green badge, date, versions |
| `inferred` | Derived from reliable sources but not directly confirmed | Amber badge + explanation |
| `unverified` | Written but unchecked | Red banner, excluded from top search results, excluded from coverage |

**`unverified` is a legitimate, visible state.** It is not a failure to be hidden. A page that
says "we have not verified this" is more useful than a page that implies verification it has not
had — and vastly more useful than no page, provided the reader can tell.

## What breaks trust fastest

Ordered by damage, from experience across the category:

1. **Confidently wrong security guidance** — propagates into production and stays
2. **Silently stale content** — the reader cannot tell, and it is the web's dominant failure mode
3. **Fabricated details** — a plausible default value, an invented error code
4. **Unattributed adaptation** — a licence breach and a credibility breach at once
5. **Coverage inflation** — stubs counted as coverage; the reader discovers the gap after trusting us
6. **Slow corrections** — a known error left live says the project is not maintained

Each has a corresponding mechanism: expert review for security content, staleness thresholds and
banners, the sourcing gate, the attribution checks, the reference-grade coverage definition, and
the 72-hour correction SLO.

## The fabrication problem

The highest-severity failure mode in an AI-assisted project, stated plainly:

> A fabricated detail is **indistinguishable from a verified one** once it is in the corpus.

There is no later audit that finds it. It has a signature, a parameter table, plausible compat
data and a confident tone. It will be retrieved, quoted, cited and copied into production. It may
end up in training data, at which point it becomes self-reinforcing — a model asked to check it
will agree, because it learned it from us.

Defences, in layers:

| Layer | Mechanism |
|---|---|
| Prevention | Sources gathered before drafting; model constrained to provided sources |
| Detection | Human verification against the primary source, per claim |
| Containment | `confidence` field; unverified content is marked and excluded |
| Audit | `authoring.prompt_version` makes blast radius queryable |
| Recovery | Correction path with a 72-hour SLO and a public changelog |

**No single layer is sufficient.** Prevention fails because models are fluent; detection fails
because humans skim; containment fails if someone sets the field optimistically. Depth is the
strategy.

## Corrections

### Reporting
Every page has a correction link producing a pre-filled issue with the page ID, the claim, and the
reader's correction. No account required to report — friction here costs us errors we would
otherwise have found.

### Triage

| Severity | Definition | Response |
|---|---|---|
| **S1** | Security-relevant error, or one that causes data loss | Unpublish within 1 hour; fix within 24 |
| **S2** | Factually wrong normative claim | Fix within 72 hours (Tier 1 metric) |
| **S3** | Misleading but not wrong; missing caveat | Fix within 2 weeks |
| **S4** | Style, typo, clarity | Normal queue |

S1 content is **unpublished first and fixed second**. A wrong security page serving readers while
someone drafts a careful fix is doing damage the whole time.

### Transparency

Corrections are public:
- Page history shows what changed and why
- A corrections changelog at `/changelog`
- S1 and S2 corrections noted on the page for 30 days
- The corrections rate is published as a Tier 1 metric

**Publishing our own error rate is the strongest possible trust signal**, and the one almost
nobody offers. A project that never reports errors is not error-free; it is not looking.

## Trust in projections

Provenance must survive every surface. A chunk that reaches an AI system without its verification
date, or a bundle that reaches a reader without attribution, breaks the chain exactly where we
cannot see it. CI verifies provenance presence in: page HTML, page JSON, each chunk, bundle
manifests, bulk export records, and MCP responses.

## Our own obligations

| Obligation | Enforced by |
|---|---|
| Never present unverified content as verified | `confidence` field, CI gate |
| Never hide a known error | Public changelog, correction SLO |
| Never inflate coverage | Reference-grade definition, anti-metrics |
| Never break a citation URL | No hard deletes, permanent redirects |
| Never remove provenance | CI checks across all projections |
| Never let maintenance lapse silently | Staleness banners, automated re-verification issues |

The last one deserves emphasis. **The most likely way this project loses trust is not a dramatic
error — it is quiet abandonment**: a corpus that was accurate in 2027 and is still being served,
undated, in 2031. The staleness mechanism exists so that a lapse is visible to readers even if
nobody is left to announce it.

---

*AI section complete. Next: [Governance model](../06-governance/00-governance-model.md).*
