# ADR-0017: Citation is not reproduction; a cited authority needs no licence clearance

- **Status:** proposed.
- **Date:** 2026-12-29
- **Deciders:** the owner identified that LC002 conflated citing a source with reproducing it, which
  made the corpus permanently unpublishable; an AI agent implemented the fix and drafted this record
  for the owner to ratify.

## Context

LC002 refused to let any published page cite a source whose licence a person had not yet read — its
message said "A person must read its licence before a published page may cite it." Eleven of the
registry's sources are Mode A specifications (ECMA-262, the IETF RFCs, CPython, POSIX, the WHATWG and
W3C standards, the PostgreSQL docs), and two of those (POSIX, ECMA-262) are not open-licensed and never
will be. So the gate did not *delay* publication of a page that cites a formal standard; it *forbade*
it, permanently — and a reference page that cites a formal standard is the thing this project exists to
write. The registry already records, in each source's `mode`, whether we reproduce its text (B,
adaptation; C, data import) or only cite it as authority in our own words (A), yet LC002 ignored that
field for every mode but D.

## Decision

LC002, and its sibling attribution-notice gate FM016, now apply only to the reproduction modes (B and
C), keyed on a single `reproduces(mode)` predicate; a Mode A citation is exempt from both, and Mode D
stays uncitable (LC001). **This narrows a safety gate, deliberately.** It is correct rather than merely
convenient because copyright restricts copying, not bibliography: a Mode A page reproduces none of its
source's protected expression — it writes its own prose and records a pinned section pointer — so no
grant of licence is needed to cite it, any more than a textbook needs a publisher's permission to cite
a standard by clause number. Facts are not copyrightable. Citation *accuracy* stays gated exactly as
before: every `sources[]` entry must carry a resolvable `pinned_ref` (FM004, schema-required), which
this change does not touch. The honest grounds to disagree, which a reviewer should weigh: the exemption
trusts the `mode` field, so a source mislabelled Mode A when its page in fact reproduces the source's
wording would slip through; "facts are not copyrightable" is strongest under US law (Feist v. Rural) and
some jurisdictions grant sui-generis database rights; and a proprietary read-only source such as POSIX
is now citable without a person first reading its terms, on the view — which the reviewer may reject —
that citing a clause number cannot breach them.

## Consequences

- **Positive.** Every page that cites a specification as authority — all 123 machine-ready generated
  pages, and every reference page the project intends to write — can reach `status: published` without
  waiting on licence reviews that would never complete. After this change the sole remaining licence
  blocker for those 123 pages is `bcd` (Mode C, CC0 claimed; one human confirmation), which
  `wefik publishable` now names directly.
- **Negative.** The gate no longer forces a person to look at a Mode A source's terms before it is
  cited, so a mis-classified source — one marked Mode A whose page actually reproduces its text — is
  caught only by review, not by the gate. The `mode` field becomes load-bearing: getting it wrong is now
  a licence risk, not merely a bookkeeping one.
- **Trigger for revisiting.** Revisit if an audit finds any page classified Mode A that reproduces
  source expression (prose, code, or substantial structure beyond a cited identifier), or if the
  registry adds a cited source governed by database / sui-generis rights in a jurisdiction the site
  serves. Either event means the citation/reproduction line no longer matches the `mode` field, and the
  gate must move with it.
