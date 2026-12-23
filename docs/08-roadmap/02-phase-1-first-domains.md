# Phase 1 — First domains

**Goal:** three domains at tranche-1 depth, all six page types in real production use, the
verification loop running at a sustainable rate.

**Prerequisite:** Phase 0 gate passed. No exceptions — Phase 1 produces thousands of pages, and
producing them against an unproven model is the failure Phase 0 exists to prevent.

## Domains

| Domain | First topics | Why first |
|---|---|---|
| `protocols` | HTTP semantics, headers, status codes, URI, JSON, Unicode basics | High stability, high value, badly served. Written once, correct for years |
| `languages` | JavaScript builtins, Python stdlib core | Highest demand; clear entity universes from the specs |
| `data` | PostgreSQL functions, types, DDL; SQL query semantics | Real demand, scattered documentation, openly-licensed primary sources |

See the rationale in [`../02-content/08-coverage-map.md`](../02-content/08-coverage-map.md).
Frameworks are deliberately absent despite being the highest-traffic content: a framework page
needs re-verification every 90 days, and committing the verification budget there before the
corpus has a durable foundation is how the project stalls.

## Deliverables

### Content
- Entity universes declared for every topic in scope, with sources and tranche assignment
- Tranche 1 at ≥ 60% reference grade across all three domains
- At least 20 reference-grade pages of each of the six page types
- Compat covering every declared target per domain

### Process
- The verification loop running with a measurable throughput figure
- Verifier role granted to at least one person per domain who is not the primary author
- Re-verification scheduling live: staleness thresholds trigger issues automatically
- AI-assisted authoring loop operating inside its limits, including the verification ratio cap

### Product
- Coverage page live, with honest denominators
- Target lens shipped — set your environment, the site adapts
- Domain and topic index pages
- `/legacy` section established, even if thin
- Correction path live and exercised end to end at least once

### Tooling
- Incremental builds working
- `wefik grade --explain` in regular use by authors
- Compat import from BCD (Mode C) running with diff review

## The twenty-page rule

**No bulk generation of a page type before 20 reference-grade examples of it exist.**

The reason is specific: the first twenty pages of a type are where the pattern is discovered — the
block ordering that reads well, the caveats worth stating, the example style that teaches. Pattern
discovery happens through writing, and generating ten thousand pages against a pattern nobody has
tested produces ten thousand pages that must be re-cut.

## Exit gate

- [ ] 3 domains ≥ 60% tranche-1 reference grade, with declared universes
- [ ] ≥ 20 reference-grade pages per page type
- [ ] Verified coverage ≥ 95% of published pages
- [ ] Staleness rate < 10%
- [ ] Zero unsourced normative claims (hard gate, already enforced)
- [ ] **`sources/registry.yaml`: `licence_review_complete: true`, and every *cited* source
      `licence_verified` by a named human.** The registry calls this a blocking prerequisite for
      Phase 1 and nothing enforced it — R3 is rated S1 and "propagates into every mirror and
      download; cannot be recalled", so it belongs in a gate, not in a note
- [ ] Correction latency measured; median < 72h on real corrections
- [ ] Re-verification loop has processed at least one full cycle
- [ ] Zero anti-metric breaches — in particular, stub-to-reference ratio < 0.3
- [ ] Target lens works across all three domains
- [ ] Coverage page shows real denominators, gaps included
- [ ] Build time within target for the corpus size
- [ ] All Phase 0 accessibility and offline gates still passing at scale

## Risks specific to this phase

| Risk | Mitigation |
|---|---|
| Verification cannot keep pace with drafting | The verification-ratio cap halts bulk generation automatically |
| The content model proves wrong at scale | Found at thousands, not tens of thousands. Model changes are an ADR and a migration, not a rewrite |
| A single author verifies their own work | Hard gate: `verified_by` ≠ sole author |
| Coverage inflation to hit the 60% target | Reference-grade definition is computed, not asserted; anti-metric on stub ratio |
| Scope creep into frameworks | Domain list for the phase is fixed; changes need an RFC |

The fourth row is the one to watch. A 60% target creates direct pressure to loosen what counts,
and the only defence is that the definition is machine-computed and the anti-metric is a gate.

---

*Next: [Phase 2 — Machine surfaces](03-phase-2-machine-surfaces.md).*
