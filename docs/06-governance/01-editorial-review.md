# Editorial review

The review rubric. Reviewers work through it in order; the order is deliberate, because an
unsourced page does not need a style review.

## Before human review

Automated gates run first and must pass. Reviewers never spend attention on:

- Schema validity
- Link integrity
- Banned words
- Example execution
- Formatting
- Taxonomy and tag validity
- Attribution presence

If a reviewer finds themselves checking one of these by hand, the gate is missing and that is a
tooling bug worth filing.

## The rubric

### 1 — Sourcing (blocking)

- [ ] Every normative claim traceable to a `sources[]` entry
- [ ] Every source has a `pinned_ref`, not just a URL
- [ ] Sources are primary where a primary source exists
- [ ] No Mode D source cited
- [ ] Attribution present where the licence requires it

**Fail here and stop reviewing.** Everything downstream is wasted effort on a page that cannot
publish.

### 2 — Technical accuracy (blocking)

- [ ] Signature matches the source exactly
- [ ] Every parameter documented, with type, required-ness and default
- [ ] Return value correct and complete
- [ ] Error conditions complete — check the source for ones the page omits
- [ ] Compat rows match the source
- [ ] No fabricated detail (defaults, error types and version numbers are the usual suspects)
- [ ] Examples are correct, not merely runnable

> **"Correct, not merely runnable" is the line reviewers most often let slide.** An example can
> execute cleanly and still demonstrate a deprecated pattern, use an API incorrectly while
> producing the right output by coincidence, or teach a habit that fails at scale. Execution is a
> gate, not a review.

### 3 — Scope and type (blocking)

- [ ] The page is the right type for what it does
- [ ] It does not drift into another type's job
- [ ] Topic placement correct in the taxonomy
- [ ] Version scope explicit
- [ ] Lifecycle correct
- [ ] Length within the type's range

### 4 — Structure and chunkability

- [ ] First sentence answers the title's question
- [ ] Each section stands alone — no orphan pronouns, no "as mentioned above"
- [ ] Headings are complete, searchable noun phrases
- [ ] Blocks are correctly typed (`caveat` vs `security` vs `performance`)
- [ ] Tables used where there are parallel dimensions

### 5 — Style

- [ ] Voice matches the style guide
- [ ] No banned words (gate catches most; check for near-misses)
- [ ] Facts and recommendations clearly separated
- [ ] No "as of this writing", "currently", "latest version"
- [ ] Terminology matches upstream spelling

### 6 — Examples

- [ ] Complete and copy-pasteable
- [ ] Minimal — one concept each
- [ ] Secure by default (see [`../02-content/05-code-sample-standards.md`](../02-content/05-code-sample-standards.md))
- [ ] Output shown where it produces output
- [ ] Realistic data, not `foo`/`bar`
- [ ] Verify mode appropriate; `verify=none` has a stated reason

### 7 — Accessibility

- [ ] Diagrams have equivalent text descriptions
- [ ] No meaning carried by colour alone
- [ ] Tables have real headers
- [ ] Link text is descriptive
- [ ] Heading levels do not skip

### 8 — Completeness

- [ ] Reference pages meet the reference-grade bar
- [ ] `related[]` populated with the obvious neighbours
- [ ] Concept pages have at least one real misconception addressed
- [ ] Guides state prerequisites and failure modes

## Review by page type

Different types fail differently. Where to look first:

| Type | Highest-risk area |
|---|---|
| `reference` | Omitted parameters and error conditions; fabricated defaults |
| `concept` | Mechanism replaced by metaphor; unfalsifiable explanation |
| `guide` | Undeclared starting state; steps without verifiable outcomes |
| `tutorial` | **Teaching an outdated or insecure pattern because it is easier to explain** |
| `recipe` | Missing caveats; unstated version scope |
| `cheatsheet` | Drift from the reference pages it summarises |

The tutorial row is the one with the longest-lasting consequences. A beginner cannot detect that
they are being taught a pattern the industry abandoned, and they will carry it for years. Review
tutorials for *what the reader will learn as habit*, not only for correctness.

## Verification versus review

Distinct activities, and the distinction is load-bearing:

| | Verification | Review |
|---|---|---|
| Question | "Is this claim true per the source?" | "Is this a good page?" |
| Requires | The primary source open | Domain judgement |
| Output | `confidence`, `last_verified`, `verified_against` | Approve / request changes |
| Who | Verifier in the domain, not the author | Reviewer in the domain |

One person may do both if they hold both roles. **Neither may be the sole author.**

## Reviewer conduct

- Request changes with a reason and, where possible, a suggested fix
- Distinguish blocking from non-blocking feedback explicitly
- Do not relitigate style-guide decisions in PRs — change the guide instead
- Do not block on personal preference
- Approve when the bar is met, not when the page matches how you would have written it

The last point is where documentation review usually goes wrong. The bar is the bar.

## Review SLOs

| | Target |
|---|---|
| First response | 7 days |
| Small fix (typo, link) | 2 days |
| Full page review | 7 days |
| Reassignment if stalled | 14 days |
| Security correction (S1) | 1 hour to unpublish |

## Self-review checklist for authors

Run before requesting review. Respecting reviewer attention is how a project keeps reviewers.

1. Does the first sentence answer the question?
2. Is every normative claim sourced with a pinned ref?
3. Do the examples run? Did you run them?
4. Would each section make sense quoted alone?
5. Is the version scope stated?
6. Any banned words?
7. Would you rely on this page in production?

---

*Next: [Quality bar](02-quality-bar.md).*
