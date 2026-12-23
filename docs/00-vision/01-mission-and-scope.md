# Mission and scope

## Mission

> Build and maintain the most complete, most current, most verifiable and most
> machine-readable corpus of software knowledge in existence, and publish it openly so that
> humans, tools and AI systems can all rely on the same ground truth.

## The scope, stated as domains

Scope is defined by *domain coverage*, not by page count. The corpus is organised into eleven
top-level domains. Each has an owner, a coverage target and a tranche order — see
[`../02-content/08-coverage-map.md`](../02-content/08-coverage-map.md).

| # | Domain | Includes | Excludes |
|---|---|---|---|
| 1 | **Languages** | Syntax, semantics, stdlib, memory model, toolchain, idioms, evolution history | Vendor-specific IDE features |
| 2 | **Web platform** | HTML, CSS, DOM, Web APIs, HTTP semantics, browser behaviour | Individual site implementations |
| 3 | **Runtimes & engines** | Node, Deno, Bun, JVM, CLR, CPython, V8, WASM runtimes | Hosting providers |
| 4 | **Frameworks & libraries** | Major ecosystem frameworks, their models and migration paths | Every npm package ever published |
| 5 | **Data** | Relational, document, KV, graph, columnar, search engines; query languages; modelling | Proprietary schemas |
| 6 | **Protocols & formats** | HTTP, TCP/IP, TLS, DNS, gRPC, WebSocket, MQTT, JSON, Protobuf, Unicode, encodings | Private protocols |
| 7 | **Systems** | OS concepts, processes, memory, filesystems, syscalls, POSIX, Linux, Windows, macOS internals | Hardware repair |
| 8 | **Infrastructure** | Containers, orchestration, CI/CD, IaC, observability, networking, cloud primitives | Vendor pricing pages |
| 9 | **Security** | Cryptography, authn/authz, common vulnerability classes, secure defaults, threat models | Offensive tooling, exploit code |
| 10 | **Computer science** | Data structures, algorithms, complexity, concurrency, type theory, compilers, numerics | Academic paper reproduction |
| 11 | **Practice** | Testing, version control, architecture patterns, performance method, debugging method | Opinion pieces, career advice |

### The "ancient to current" axis

Explicitly in scope, and explicitly neglected by every competitor: **software that is still
running but no longer fashionable.** COBOL, Fortran, Perl 5, PHP 5→8 migration, Python 2→3,
AngularJS, jQuery, SOAP, XSLT, IE-era CSS hacks, Java 8 idioms, Windows API classics, make,
autotools, mainframe concepts.

The rationale is not nostalgia. It is that the industry's documentation of its own history is
actively decaying — vendor sites delete old versions, forums close, blogs lapse — while
hundreds of billions of dollars of production systems still depend on that knowledge. This is
real, defensible, uncontested coverage.

Historical content carries `lifecycle: legacy` or `lifecycle: historical` and renders with
appropriate framing. We document it accurately; we do not recommend it.

## Scope by page type

Six page types, no more. Each answers a different question. See
[`../02-content/02-page-types.md`](../02-content/02-page-types.md).

| Type | Question it answers | Comparable to |
|---|---|---|
| **Reference** | "What exactly does this do?" | MDN API pages |
| **Concept** | "How does this work, and why?" | MDN guides, good textbook chapters |
| **Guide** | "How do I accomplish X?" | Task-oriented how-tos |
| **Tutorial** | "Teach me this from zero." | W3Schools, but correct |
| **Recipe** | "Give me the working snippet." | Stack Overflow's best answers |
| **Cheatsheet** | "Remind me of the syntax." | devhints |

Every competitor covers one or two of these well. Covering all six *with one model and one
taxonomy* is the structural advantage.

## Non-goals

Stating these precisely is as important as stating the mission. Each one is a thing we have
decided **not** to do, with the reason.

| Non-goal | Why |
|---|---|
| **A forum, Q&A site or comment system** | Moderation cost is unbounded and it changes what the project is. Discussion belongs in the issue tracker |
| **A code playground / live execution sandbox** | Enormous security and cost surface. We link to existing playgrounds instead |
| **A course platform, certifications, or paid tiers on core content** | The corpus must be free and citable to become ground truth. Monetisation, if any, is around the corpus, never gated inside it |
| **Replacing vendor documentation** | We complement and cross-reference it. We do not mirror it and claim ownership |
| **Mirroring DevDocs** | Aggregating others' docs without unifying the model reproduces the problem we exist to solve |
| **Every package in every registry** | Unbounded, low-value, impossible to keep current. We cover what the ecosystem is actually built on |
| **AI-generated content published without human-equivalent verification** | This is the fastest possible route to destroying the project's entire value |
| **A JavaScript-heavy SPA** | Content sites must be fast, crawlable, offline-capable and readable without JS |
| **Personalisation, accounts or tracking for reading** | Reading is anonymous. No login to read. No behavioural profile |
| **Real-time collaborative editing** | Git is the editing model. Review is the quality mechanism |

## Audience, in priority order

1. **The working developer with a specific question** — optimise for time-to-answer
2. **AI retrieval systems** — optimise for chunk self-sufficiency and provenance
3. **The developer learning a new domain** — optimise for conceptual scaffolding
4. **Tool builders** — optimise for API and bulk-data access
5. **Beginners** — optimise for correctness over friendliness; they are the group most harmed
   by plausible-sounding wrong answers

Notably *not* in the list: search engine crawlers as an audience in themselves. Good structure
produces good SEO as a byproduct. Content written for crawlers is content written for nobody.

## Constraints we accept up front

- **We cannot match MDN's depth on web APIs quickly.** We pick domains where we can lead first.
- **Verification is the bottleneck, not writing.** The plan budgets for it accordingly.
- **Coverage will be visibly uneven for years.** We display coverage honestly rather than
  hiding gaps — see the coverage map. A gap you can see is a contribution opportunity; a gap
  you discover after trusting the site is a betrayal.
- **Content licensing restricts our sources far more than it restricts our competitors**,
  because we intend to be citable. That is a cost we pay deliberately.

---

*Next: [Competitive landscape](02-competitive-landscape.md).*
