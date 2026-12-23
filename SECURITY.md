# Security policy

This project has two distinct security surfaces, and they have different severities.

| Surface | What it means |
|---|---|
| **The site and tooling** | Ordinary software vulnerabilities |
| **The content** | Wrong security guidance that readers copy into production — **usually the more serious of the two** |

## Reporting

**Do not open a public issue for a vulnerability.** Use GitHub's private vulnerability reporting on
this repository.

Include: what it is, how to reproduce it, and what an attacker could do. If you have a suggested
fix, say so — but a report without one is still welcome.

| | Target |
|---|---|
| Acknowledgement | 48 hours |
| Initial assessment | 5 days |
| Fix for a confirmed high-severity issue | 30 days |
| Public disclosure | after a fix ships, coordinated with you |

## Reporting wrong security content

**This is the report we most want.** A page that recommends an insecure pattern does more damage
than most site vulnerabilities, because the damage lands in other people's production systems and
stays there.

Report it the same private way if the guidance is actively dangerous. Otherwise a normal issue is
fine — use the correction link on the page.

Content security issues are triaged as **S1**:

- Unpublished within **1 hour**, before a fix is drafted. A wrong security page serving readers
  while someone writes a careful correction is doing damage the whole time
- Fixed within **24 hours**
- Noted publicly on the page for 30 days after correction
- Every other page by the same author in the `security` domain is re-reviewed

## Our security posture

The attack surface is deliberately small, and preserving that is a reason to reject features.

| Property | Consequence |
|---|---|
| No reader authentication | No credential surface on reads |
| No user-generated content rendered | No stored-XSS surface |
| No cookies, no reader tracking | Nothing to steal from a session |
| No third-party scripts | No supply chain in the browser |
| Static assets, no origin server | Nothing to patch at 3am |
| No writes through the API | No injection path into the corpus |
| Secrets only in CI and host config | Secret scanning enabled |

Strict CSP, no external fonts, dependency review and SBOM generation in CI, signed and checksummed
exports.

## Content security standards

From [`docs/02-content/05-code-sample-standards.md`](docs/02-content/05-code-sample-standards.md),
enforced in review because samples get copied into production:

| Never in a sample | Always |
|---|---|
| String-concatenated SQL | Parameterised queries |
| `md5`/`sha1` for passwords | `argon2id` or `bcrypt` |
| Disabled TLS verification | Proper verification |
| Hardcoded secrets | Environment variables |
| `eval` on input | The safe alternative |
| Unvalidated input into a shell | Argument arrays, no shell |

A sample that *must* show an insecure pattern to explain a vulnerability is wrapped in a `security`
block with an explicit "do not use this" marker, and the correct version comes immediately
**after** — so it is what the reader's eye lands on last.

## Security review requirement

Any page in the `security` domain, and any security-relevant page in another domain
(authentication, cryptography, input handling, secrets, permissions), requires review by a
**security reviewer**.

**There is no exception clause.** Not for deadlines, not for maintainers, not for content that
seems obvious — "obvious" security guidance is a substantial fraction of wrong security guidance.
If no security reviewer is available, the content waits. See
[`docs/06-governance/03-roles.md`](docs/06-governance/03-roles.md).

## Scope

In scope: this site, the API, the tooling, the published content, the exports and bundles.

Out of scope: third-party services, social engineering, physical access, denial of service against
a CDN, and findings that require a compromised client.
