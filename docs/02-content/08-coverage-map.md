# Coverage map

Coverage is the project's honesty mechanism. It is measured in **entities documented to reference
grade against a declared entity universe** — never in page count.

This document defines how coverage is computed. The live numbers are generated from the corpus
and published at `/coverage` and `/api/v1/coverage`.

## Definitions

| Term | Definition |
|---|---|
| **Entity universe** | The enumerated set of documentable entities for a topic, derived from the primary source (spec index, stdlib listing, header file, CLI help, protocol registry) |
| **Documented** | A page exists with `status: published` referencing the entity |
| **Reference grade** | Meets the bar in [`../06-governance/02-quality-bar.md`](../06-governance/02-quality-bar.md) — all params, returns, errors, compat, ≥ 1 verified example, all normative claims sourced |
| **Tranche** | A prioritised slice of the universe. Tranche 1 is what most developers actually touch |
| **Coverage %** | reference-grade entities ÷ universe size, per topic |

A stub referencing an entity **does not count**. A page at `confidence: unverified` **does not
count**. This strictness is the whole point: a coverage number that counts stubs is a number you
cannot use to make decisions.

## Declaring a universe

Before authoring begins in a topic, its universe is declared:

```yaml
# taxonomy/universes/languages-python-stdlib-collections.yaml
topic: "languages/python/stdlib/collections"
source:
  type: source-code
  url: "https://github.com/python/cpython/blob/v3.14.0/Lib/collections/__init__.py"
  pinned_ref: "v3.14.0"
  accessed: "2026-12-01"
universe_size: 9
entities:
  - { name: "Counter",      tranche: 1 }
  - { name: "defaultdict",  tranche: 1 }
  - { name: "deque",        tranche: 1 }
  - { name: "OrderedDict",  tranche: 1 }
  - { name: "namedtuple",   tranche: 1 }
  - { name: "ChainMap",     tranche: 2 }
  - { name: "UserDict",     tranche: 3 }
  - { name: "UserList",     tranche: 3 }
  - { name: "UserString",   tranche: 3 }
```

**Declaring the universe before writing is what makes coverage a real metric.** Without it,
"coverage" is a number divided by an unstated denominator, which is to say a number divided by
whatever makes us look best.

## Tranches

| Tranche | Criterion | Target |
|---|---|---|
| **1** | Entities most developers encounter — the working set | 90% reference grade |
| **2** | Entities specialists need | 60% |
| **3** | Completeness — rarely-used, legacy, deeply internal | 30% |

Tranche assignment is a judgement call made by the domain owner and recorded in the universe
file, informed by search-query data, upstream usage statistics and ecosystem surveys. It is
revisited quarterly — zero-result searches are a direct signal that something is mis-tranched.

## Domain plan

Initial targets and sequencing. Numbers are planning estimates; actual universe sizes are
established when each universe file is authored.

| Domain | First topics (tranche 1) | Phase |
|---|---|---|
| `languages` | JavaScript builtins, Python stdlib core, Rust std core, Go stdlib core, SQL standard | 1 |
| `protocols` | HTTP semantics + headers + status codes, URI, JSON, Unicode basics | 1 |
| `data` | PostgreSQL functions/types/DDL, SQL query semantics, indexing concepts | 1 |
| `web-platform` | CSS layout concepts, HTTP caching, DOM events | 2 |
| `runtimes` | Node core modules, V8 concepts, WASM basics | 2 |
| `systems` | POSIX syscalls, Linux process/memory/filesystem concepts | 2 |
| `security` | Crypto primitives, authn/authz patterns, OWASP vulnerability classes | 2 |
| `infrastructure` | Container concepts, Kubernetes core objects, Git internals | 3 |
| `cs` | Data structures, complexity, concurrency primitives | 3 |
| `frameworks` | React, Django, Spring — concepts and migration paths | 3 |
| `practice` | Testing, debugging method, architecture patterns | 3 |

### Why this order

`protocols` and `languages` first because they are **high-stability, high-value, and
under-served**. HTTP semantics are stable for years, universally needed, and currently scattered
across RFCs that most developers never read. Writing them once produces durable value and they
will not need re-verification every quarter.

`frameworks` last because it is the **highest-churn, lowest-durability** domain. A React page
written today needs re-verification in 90 days. Starting there would consume the verification
budget before the corpus has a foundation.

This is deliberately the opposite of what a traffic-maximising strategy would choose. Framework
pages get the most search traffic. We take the durable value first, because an audience that
arrives before the corpus is trustworthy leaves and does not return.

## The legacy tranche

A deliberate, parallel track: ecosystems still running in production whose documentation is
decaying. Prioritised by (production footprint × documentation decay rate):

| Target | Why |
|---|---|
| Python 2 → 3 migration semantics | Enormous remaining footprint, upstream docs archived |
| Java 8 idioms and migration | Still the most-deployed Java |
| PHP 5 → 8 | Large legacy web footprint |
| Perl 5 | Critical infrastructure, shrinking community |
| jQuery / AngularJS | Vast deployed base, upstream docs fading |
| COBOL / mainframe concepts | Financial systems; near-zero accessible documentation |
| SOAP / XSLT / XML-era tooling | Enterprise integration, actively decaying |
| IE-era CSS and JS compatibility | Required for maintaining old intranets |

Nobody else is doing this. The demand is real and funded. It is the clearest uncontested ground
available to us.

## Reporting

`/coverage` shows, per domain and topic:

- Universe size, documented count, reference-grade count, coverage % by tranche
- Verification freshness distribution
- Gaps, **ordered by search demand** — so a contributor sees the highest-value missing page first
- Trend over time

The gap list is also the contribution funnel. A visible gap is an invitation; a hidden gap is a
trap for a reader who trusted us.

## Honesty rules

**C1 — Never report coverage without its denominator.** "400 pages" is meaningless; "400 of 612
entities" is a fact.

**C2 — Never count stubs.** Enforced by the reference-grade definition in CI.

**C3 — Show gaps as prominently as coverage.** A domain at 12% says 12%, on the domain landing
page, where readers see it before they trust us.

**C4 — Topics with no declared universe show as "universe not declared"**, never as 0% and never
as 100%. An undeclared universe is an unknown, and saying so is more useful than either default.

---

*Content section complete. Next: [Ingestion strategy](../03-ingestion/00-strategy.md).*
