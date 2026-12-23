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
- Set `required_targets` for each topic subtree in the domain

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

## Bootstrapping — how the first roles come to exist

**The role requirements above form a closed cycle, and with nobody holding any role the cycle has
no entry point.** This is not a hypothetical: it blocks Phase 0's exit gate, which requires six
seed pages "verified by a human who is not the author."

Read literally:

| Role | Requires | Which requires |
|---|---|---|
| Verifier | 10 merged reference-grade pages, granted by a **domain owner** | a domain owner |
| Reference grade | `confidence: verified`, set only by a **verifier** | a verifier |
| Reviewer | **verifier** status in the domain | a verifier |
| Domain owner | sustained **reviewing**, plus **maintainer** appointment | a reviewer and a maintainer |
| Maintainer | **maintainer consensus** | maintainers, who do not exist |

Verifier needs domain owner needs maintainer needs maintainer. The only escape in the text above
is "or demonstrated equivalent expertise", which names no evidence standard and — more to the
point — **no grantor who exists**.

Left unresolved, this gate gets bypassed on day one by a maintainer self-granting verifier, which
this document itself identifies as the exact mechanism by which "every documentation project that
lost its quality bar lost it this way." Writing the bootstrap down is what makes the bypass
unnecessary.

### The founding exception

1. **Founding maintainers are named in an ADR**, by handle, with the expertise that justifies the
   role. Until that ADR exists and names at least one person, **no page may be published** — not
   even a seed page. `status: draft` is always available and is where unverified work belongs.
2. **Founding maintainers may grant verifier directly**, on evidence recorded in the granting ADR,
   without the 10-page prerequisite and without a domain owner. This is the only permitted
   shortcut and it expires: once a domain has its first domain owner, grants in that domain follow
   the normal path.
3. **A founding maintainer may verify a page they did not author**, including during Phase 0. The
   non-author requirement is absolute and has no founding exception — it is the one rule that
   makes verification mean anything.
4. **A founding maintainer may never verify their own authoring.** With a single founding
   maintainer, that person authors or verifies a given page, never both. This is the binding
   constraint on Phase 0, and it is why **Phase 0 needs at least two humans.** Not two
   full-time — two people willing to read a spec and sign off on six pages.
5. **Every founding grant is recorded** in `adr/` with the date, the grantee, the evidence and the
   granting maintainer. The founding period's whole audit trail is those ADRs.
6. **The security-reviewer role has no founding exception.** No `security`-domain content is
   published until someone meets the stated bar. If nobody does, the domain stays empty — which is
   the correct outcome, not a blocker to work around.

### What this project does not yet have

Stated plainly, because no other document in this repository says it:

**There are no maintainers, no domain owners, no verifiers, no reviewers and no security
reviewers. The only identity appearing anywhere in this repository is `wefik-planning`, which is a
planning handle, not a person who has verified anything.** The cost model is denominated in FTEs
and no document names a person, a team size, available hours per week, or a funding source.

**This is the first question to answer, ahead of any code.** Until it is answered the honest
coverage figure is zero, and every gate that requires a non-author human is unsatisfiable.
See [`04-rfc-process.md`](04-rfc-process.md) to propose the founding ADR.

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
