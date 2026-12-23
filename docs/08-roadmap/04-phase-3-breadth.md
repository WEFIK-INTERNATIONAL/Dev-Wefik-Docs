# Phase 3 — Breadth

**Goal:** six or more domains at tranche-1 depth, the legacy tranche established as a real
differentiator, and **community review capacity built before community contribution is recruited**.

## Deliverables

### Content
Add to the Phase 1 three:

| Domain | First topics |
|---|---|
| `web-platform` | CSS layout concepts, HTTP caching in practice, DOM events |
| `runtimes` | Node core modules, V8 concepts, WASM basics |
| `systems` | POSIX syscalls, Linux process/memory/filesystem concepts |
| `security` | Crypto primitives, authn/authz patterns, OWASP vulnerability classes |

Plus the **legacy tranche** as a deliberate, visible track — Python 2→3 semantics, Java 8 idioms,
PHP 5→8, jQuery/AngularJS, SOAP/XSLT. See
[`../02-content/08-coverage-map.md`](../02-content/08-coverage-map.md).

### Community — the real deliverable of this phase
- Verifier and reviewer cohorts in at least four domains
- Domain owners appointed for every active domain
- Contribution ladder live: rungs 3 and 4 (compat rows, examples) genuinely usable
- Review SLOs published and met
- `wefik new` and `wefik grade --explain` in routine contributor use

### Integrations
- Editor extensions: VS Code, JetBrains, Neovim
- CLI lookup (`wefik <query>`)
- Dash/Zeal docset generation
- RSS/Atom feeds per domain

### Ingestion at scale
- Mode B pipeline operating for at least one openly-licensed prose source, with full review
- Mode C running for BCD, endoflife.date and target version feeds
- Attribution verified across every projection

## The security domain caveat

`security` enters here rather than in Phase 1 for one reason: it requires security reviewers, and
the role cannot be filled by general contributors. The quality bar has **no exception clause** for
this domain, including for maintainers and including under deadline.

If security reviewers are not available, `security` is deferred to Phase 4. Shipping unreviewed
security content to hit a phase target would be the single most damaging thing this project could
do — it is the failure mode with the longest half-life and the widest blast radius.

## Exit gate

- [ ] 6+ domains ≥ 60% tranche-1 reference grade
- [ ] ≥ 2 domains ≥ 90% tranche 1
- [ ] Legacy tranche: ≥ 3 ecosystems with real coverage and `lifecycle` framing
- [ ] Review capacity: median first response within 7 days, sustained over 90 days
- [ ] ≥ 4 domains with a verifier who is not the primary author
- [ ] Domain owners appointed for every active domain
- [ ] Rungs 3–4 contributions arriving and being merged from outside the core team
- [ ] Editor extension shipped for at least one editor, with lookup working offline
- [ ] All security-domain pages reviewed by a security reviewer — **no exceptions recorded**
- [ ] Mode B ingestion completed for one source with attribution verified in every projection
- [ ] Tier 1 metrics at target; zero anti-metric breaches
- [ ] Build time within target at corpus size
- [ ] Re-verification load measured and sustainable against available capacity

The re-verification item is the quiet one. By Phase 3 the standing re-verification load is
material — see [`../07-operations/02-cost-model.md`](../07-operations/02-cost-model.md). If it
already exceeds capacity, Phase 4's volume targets are unreachable and the right response is to
narrow scope rather than let staleness climb.

## Risks specific to this phase

| Risk | Mitigation |
|---|---|
| Contributors recruited before reviewers exist | Gate requires sustained review SLOs *before* any recruitment push |
| Quality bar erodes under contribution volume | `wefik grade` is computed; anti-metrics gate the phase |
| Security content shipped without expert review | Hard role requirement; domain deferred if unfilled |
| Breadth pursued at the cost of depth | Gate requires 2 domains at 90%, not only 6 at 60% |
| Editor extension ships against an unstable API | Phase 2 API stability is a prerequisite |

---

*Next: [Phase 4 — Scale](05-phase-4-scale.md).*
