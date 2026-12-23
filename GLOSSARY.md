# Glossary

Terms used across this repository with a specific meaning. Where a term appears in more than one
document, this file is authoritative.

## Content model

**Entity** — A documentable thing in software with identity independent of any page about it: a
function, CSS property, HTTP header, CLI flag, syscall, SQL function. The pivot of the data model.
`{domain}/{topic-path}#{name}`.

**Page** — A document of one of six types, *about* one or more entities. Some pages cover one
entity, some many, some none.

**Block** — A typed unit inside a page: `prose`, `signature`, `params`, `compat`, `example`,
`caveat`, `security`, and so on. Blocks carry their own confidence and sources, which is what makes
per-claim verification possible.

**Chunk** — A retrieval unit derived deterministically from a block at build time. Never authored.
Carries a self-sufficient header, scope and provenance.

**Domain** — One of eleven fixed top-level areas. Closed set; ADR to change.

**Topic** — A node in the taxonomy tree inside a domain. One parent only.

**Target** — Anything versioned that support can be asserted against: a language, runtime, engine,
browser, database, OS, package or spec. Declared in `taxonomy/targets.yaml` with a version scheme.

**Universe** — The enumerated set of documentable entities for a topic, declared from a pinned
primary source *before* authoring begins. The denominator of every coverage figure.

**Tranche** — A prioritised slice of a universe. Tranche 1 is the working set most developers touch.

## Quality and trust

**Normative claim** — A statement a reader could act on and be wrong: signatures, defaults, return
values, error conditions, version support, security guidance, performance characteristics,
behavioural guarantees. Requires a source.

**Primary source** — A specification, RFC, commit-pinned source code, or official release notes.
Not a blog post, not another reference, not a model's recollection.

**`pinned_ref`** — The durable part of a citation: a spec section, RFC number, commit SHA or release
tag. **A URL alone is not provenance** — the page behind it changes and the claim silently becomes
unsupported.

**Verification** — A human who is not the sole author opening the primary source and checking each
normative claim. Distinct from review.

**Review** — A domain reviewer judging whether it is a good page. Distinct from verification.

**Confidence** — `verified` (checked against a primary source by a human), `inferred` (derived from
reliable sources but not directly confirmed), `unverified` (written but unchecked). Set per block.

**Reference grade** — Meets the full bar in `docs/06-governance/02-quality-bar.md`. The only grade
that counts toward coverage. A stub does not count; an unverified page does not count.

**Staleness threshold** — The per-domain age at which a page's `last_verified` triggers automatic
re-verification and a visible banner. 90 days for fast-moving domains, 365 for stable ones, none for
`historical`.

**Anti-metric** — A measure that indicates a problem when it *rises*. A breach blocks a phase gate,
with no override.

## Lifecycle

**`lifecycle`** — The state of the *subject*: `current`, `maintenance`, `legacy`, `historical`,
`experimental`.

**`status`** — The state of the *page*: `draft`, `review`, `published`, `deprecated-page`,
`archived`. Nothing is ever hard-deleted.

**Legacy tranche** — Deliberate coverage of ecosystems still running in production whose
documentation is decaying: Python 2→3, Java 8, PHP 5, Perl 5, jQuery, AngularJS, COBOL, SOAP.
Uncontested ground, and efficient: once verified, historical content has no staleness threshold.

## Ingestion

**Mode A** — Primary authoring. Read the source, establish the facts, write our own expression.
The default and the backbone.

**Mode B** — Licensed adaptation from openly-licensed content.

**Mode C** — Structured data import (compat data, version feeds).

**Mode D** — Reference only. Consulted for scope; nothing reused. W3Schools, Stack Overflow and
DevDocs are Mode D, and CI rejects any page citing them.

**Mode D guard** — The CI check that enforces the above. Listing a source we refuse to use makes
the refusal a gate rather than something a contributor must remember under deadline.

**`licence_verified`** — Whether a human has opened a source's actual licence page and read the
terms. While `false`, citation is blocked. Every registry entry currently ships `false`.

## Architecture

**Projection** — One of the five renderings of the corpus: site, search, API, AI surface, offline
bundle. The site is the first projection, not the product.

**Target lens** — The reader setting their environment once (`node@20`) so the whole site adapts:
unavailable entities marked, compat columns highlighted, search filtered.

**Tier 1 / Tier 2 search** — Tier 1 is static, in-browser, offline-capable, never removed. Tier 2 is
hosted, adds typo tolerance and ranking control, and degrades silently to Tier 1.

**Block-level hashing** — Computing a chunk's content hash over its block rather than its page, so a
typo fix invalidates one chunk instead of forty. What makes external mirroring economically rational.

## Governance

**ADR** — Architecture Decision Record. A decision that is now binding.

**RFC** — A proposal not yet decided.

**Verifier** — Domain-scoped role permitted to set `confidence: verified`. May not verify their own
authoring.

**Domain owner** — Owns one domain's tranches, universes and scope decisions.

**Security reviewer** — Required for all security-relevant content. No exception clause.

**Verification ratio** — Verified pages published per page drafted, rolling 30 days. Below 1.0,
bulk generation halts automatically. The circuit breaker against R1.
