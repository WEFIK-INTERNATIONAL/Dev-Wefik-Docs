# Quality bar

The definition of "good enough to publish". Referenced by the coverage metric, by CI, and by
every review.

**This is the document to read before writing a single page.**

## Three grades

| Grade | Publishable | Counts toward coverage | Indexed |
|---|---|---|---|
| **Reference grade** | ✅ | ✅ | ✅ |
| **Publishable** | ✅ | ❌ | ✅ |
| **Stub** | ✅ with banner | ❌ | Deprioritised |

## Reference grade

The bar for a page to count toward coverage. Every item is required.

### Universal

- [ ] Frontmatter complete and schema-valid
- [ ] `status: published`
- [ ] `confidence: verified` on every normative block
- [ ] `last_verified` within the domain's staleness threshold
- [ ] `verified_against` names specific versions
- [ ] `verified_by` is not the sole author
- [ ] Every normative claim has a `sources[]` entry with a `pinned_ref`
- [ ] At least one source is primary (spec, RFC, source code, release notes)
- [ ] Attribution present where required
- [ ] At least one example at `verify=run` or `verify=parse`
- [ ] No banned words
- [ ] Length within the page type's range
- [ ] Accessibility checks pass
- [ ] `related[]` populated

### Reference pages, additionally

- [ ] `signature` present and matching the source
- [ ] **Every** parameter documented with type, required-ness, default and description
- [ ] `returns` complete
- [ ] `errors` covering every documented error condition
- [ ] `compat` covering every target in the **topic's** `required_targets` (declared per topic subtree in `taxonomy/topics.yaml`, not per domain)
- [ ] At least one minimal and one realistic example
- [ ] Caveats present where the entity has known surprising behaviour

### Concept pages, additionally

- [ ] Mechanism explained, not only analogised
- [ ] At least one misconception named and corrected
- [ ] Limits and failure modes stated
- [ ] Diagram with an equivalent text description, where a diagram aids understanding

### Tutorial pages, additionally

- [ ] Prerequisites explicit with versions
- [ ] Every step has a verifiable outcome
- [ ] Checkpoints let the reader confirm their state
- [ ] Teaches current best practice
- [ ] Complete final artefact provided
- [ ] Completed end-to-end by someone other than the author

The last item is the only way to catch the missing-step problem. An author cannot see the step
they did without noticing.

## Publishable

Useful and correct, but not complete enough to count as coverage. Typical cases: a reference page
missing compat data for some targets; a concept page without a diagram; a page at
`confidence: inferred`.

Publishable pages are honest about what they lack — a visible note, not a silent gap.

## Stub

Minimal: a definition, a link to the primary source, an explicit statement that it is a stub.

**Stubs are permitted and sometimes right** — a stub that links to the authoritative source is
more useful than a 404. They must never be disguised as complete pages, and they never count
toward coverage.

A stub carries a banner: *"This page is a stub. It links to the primary source and needs
expansion."* Plus a contribution link.

## What fails, always

| Failure | Why it is absolute |
|---|---|
| A normative claim with no source | The core promise of the project |
| `confidence: verified` with no `verified_by` | Verification without accountability |
| An example that does not run, unmarked | Teaches something broken |
| An insecure pattern presented as normal | Propagates into production |
| A fabricated detail | Unfalsifiable once published |
| Close paraphrase of a proprietary source | Licence violation |
| Missing attribution on adapted content | Licence violation |
| Colour-only meaning | Accessibility |
| A tutorial teaching a deprecated pattern | Long-lived harm to beginners |

## Domain-specific additions

| Domain | Additional requirement |
|---|---|
| `security` | Reviewed by someone with demonstrated security expertise. **No exceptions.** Crypto guidance names the algorithm, parameters and threat model |
| `data` | Behaviour verified against an actual running engine, not only documentation |
| `systems` | Verified against the actual kernel or OS version named |
| `frameworks` | Version scope explicit; migration path stated for breaking changes |
| `cs` | Complexity claims stated precisely, with the cost model named |

The `security` requirement has no exception clause, including for time pressure and including for
maintainers. The asymmetry of harm justifies it: a wrong parameter description costs an afternoon,
wrong cryptographic guidance ends up in production and stays there.

## Measuring

Reference grade is computed from the corpus, not asserted:

```bash
wefik grade                     # grade distribution across the corpus
wefik grade --domain=languages
wefik grade --explain <page-id> # exactly which criteria a page misses
```

`--explain` is what makes the bar actionable rather than demoralising. "Not reference grade" is
discouraging; "missing compat for `deno` and `bun`; one example needs `verify=run`" is a task.

## Raising the bar over time

The bar is a floor, not a ceiling, and it rises:

| Phase | Addition |
|---|---|
| 1 | The bar as written here |
| 2 | ≥ 80% of examples at `verify=run`/`parse`; compat required for all declared targets |
| 3 | Two independent verifications for `security` and `cs` complexity claims |
| 4 | Every reference page has a realistic example, not only a minimal one |

Raising the bar **re-grades existing content**, which is intentional. A page that was reference
grade in Phase 1 and is not in Phase 3 appears in the coverage report as work to do, rather than
being quietly grandfathered. Grandfathering is how a quality bar becomes decorative.

---

*Next: [Roles](03-roles.md).*
