# Roles

Roles are **granted on demonstrated judgement**, not on volume of output or length of tenure.

## Role definitions

### Reader
No account, no obligation. Can report errors and request content via pre-filled issues.

Readers are the project's primary error-detection mechanism, which is why reporting has zero
friction. Requiring an account to report an error trades away the errors you would have found.

### Contributor
Anyone who opens a PR. Agrees to the DCO and the licensing terms.

**Granted:** automatically, by contributing.

### Verifier — *domain-scoped*
May set `confidence: verified`, `last_verified` and `verified_against` on pages in their domains.

**Requires:**
- ≥ 10 merged reference-grade pages in the domain, or demonstrated equivalent expertise
- Demonstrated ability to locate and read primary sources in the domain
- Granted by the domain owner

**Cannot:** verify their own authoring. Verify outside their domains.

Verifier is the most consequential role in the project, because it is where the trust model is
actually enforced. A verifier who signs off without opening the source has broken the chain, and
nothing downstream catches it.

### Reviewer — *domain-scoped*
Approves PRs in their domains.

**Requires:**
- Verifier status in the domain
- ≥ 5 reviews completed under a maintainer's supervision
- Demonstrated application of the quality bar rather than personal preference

**Cannot:** approve their own PRs. Change schema or taxonomy.

### Domain owner
Owns one domain's direction.

**Can:**
- Set tranche priorities and declare entity universes
- Approve new topics within the domain
- Grant verifier and reviewer status in the domain
- Decide scope and priority disputes within the domain
- Set the domain's required target set

**Cannot:** change cross-domain policy, schema or taxonomy structure.

**Requires:** sustained reviewing in the domain, and maintainer appointment.

### Maintainer
Project-wide responsibility.

**Can:**
- Merge
- Change schema and taxonomy via ADR
- Appoint domain owners
- Decide RFCs
- Set policy

**Cannot:** publish unreviewed content, including their own. Override the quality bar. Override
the licence policy.

**Requires:** maintainer consensus to appoint.

> **The "cannot publish unreviewed content" rule applies most strictly to maintainers**, because
> they have the technical ability to bypass review and the fewest people checking them. Every
> documentation project that lost its quality bar lost it this way — a maintainer under deadline
> self-merging "just this once", which then becomes the precedent.

### Security reviewer
A special role, not domain-scoped.

**Required for:** any page in the `security` domain, and any page in another domain whose content
is security-relevant (authentication, cryptography, input handling, secrets, permissions).

**Requires:** demonstrated security expertise — professional background, published work, or
sustained high-quality security contributions.

**No exceptions.** A security page without a security reviewer does not publish, regardless of
deadline, author seniority or how obvious the content seems. "Obvious" security guidance is a
substantial fraction of wrong security guidance.

## Granting and revoking

| Action | Decided by |
|---|---|
| Grant verifier | Domain owner |
| Grant reviewer | Domain owner |
| Grant domain owner | Maintainers |
| Grant maintainer | Maintainer consensus |
| Grant security reviewer | Maintainers, with evidence of expertise |
| Revoke any role | Maintainers, with a written reason |

Roles are **not permanent**. Inactive for 12 months → dormant, restorable on request. Repeatedly
approving content below the bar → revoked, with a written explanation.

Revocation is recorded and explained, because an unexplained revocation looks like politics and
costs more contributors than the under-quality reviews did.

## Responsibilities by role

| Role | Expected |
|---|---|
| Verifier | Open the primary source. Every time. No exceptions |
| Reviewer | Apply the rubric in order. Distinguish blocking from non-blocking |
| Domain owner | Keep the universe declarations current; respond to scope questions within 7 days |
| Maintainer | Keep governance out of the way of good work; record decisions |
| Security reviewer | Say no when it should be no |

## AI agents

An AI agent may hold **no role above contributor**.

| Agent may | Agent may not |
|---|---|
| Draft content | Set `confidence: verified` |
| Open PRs | Approve PRs |
| Run checks and report | Merge |
| Suggest priorities | Decide priorities |
| Flag issues for review | Resolve conflicts between sources |

Agent-opened PRs are clearly labelled and reviewed by a human who holds the relevant role. See
[`../05-ai/03-ai-authoring-loop.md`](../05-ai/03-ai-authoring-loop.md).

The reason is not scepticism about capability. It is that **verification requires accountability**,
and accountability requires someone who can be asked why they signed off. An agent cannot hold
that, so it cannot hold the role.

## Recognition

- `contributors[]` on every page, rendered and in the API
- A contributors page listing roles and domains
- Verifiers and reviewers credited distinctly from authors — verification is the scarce,
  undervalued work and crediting it is how it gets done

---

*Next: [RFC process](04-rfc-process.md).*
