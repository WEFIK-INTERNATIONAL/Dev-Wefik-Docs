# Differentiators

Nine things WEFIK Dev Docs does that the incumbents do not. Each is stated as a mechanism, not
an adjective — if a differentiator cannot be described as a concrete mechanism with an
acceptance test, it is marketing and does not belong here.

---

## D1 — Verification as a visible, structural property

**Mechanism.** Every page carries `last_verified` (a date), `verified_against` (a version
string), and `confidence` (`verified` | `inferred` | `unverified`) per normative block. The
renderer displays all three. A page whose `last_verified` exceeds its domain's staleness
threshold renders a visible warning and is demoted in internal ranking.

**Acceptance test.** Given any page, a reader can state its verification age and the version it
was checked against within two seconds, without scrolling.

**Why it matters.** This is the cheapest trust mechanism in existence and almost nobody ships it.

---

## D2 — Compatibility as data, generalised beyond browsers

**Mechanism.** A `compat` block expressing support across arbitrary *targets*: language
versions, runtimes, engines, database engines, OS releases, package versions — not just
browsers. Each entry carries `since`, `until`, `notes`, `flags` and a source reference. Served
as JSON at `/api/v1/compat/{entity}`.

**Acceptance test.** A tool can query "which Python versions support this syntax" or "which
Postgres versions support this operator" and receive structured data, not prose.

**Why it matters.** BCD proved the model is valuable; it has never been applied outside browsers.

---

## D3 — One content model across every ecosystem

**Mechanism.** A single schema (`schemas/page.schema.json`) with six page types and one entity
model. A Rust trait method, a Postgres function, an HTTP header and a kubectl flag are all
*entities* with signature, parameters, returns, errors, compat and examples in the same shape.

**Acceptance test.** A reader who has used one reference page on the site can use any other
without re-learning the layout. A parser written for one page type parses all pages of that
type across all domains.

**Why it matters.** It is the thing aggregation structurally cannot do, and it compounds —
every new domain is cheaper than the last.

---

## D4 — Retrieval-first publishing

**Mechanism.** Every page is published simultaneously as HTML, raw Markdown
(`/{path}.md`), structured JSON (`/api/v1/pages/{id}`), and a pre-chunked embedding-ready
representation with stable chunk IDs and per-chunk provenance. Plus `llms.txt`, a bulk corpus
export, and a documented MCP server.

**Acceptance test.** A retrieval system can ingest the corpus and return a correctly attributed,
correctly scoped answer **without ever rendering HTML or scraping**.

**Why it matters.** Most reads are already mediated by machines. Building for the rendered page
alone is building for a shrinking surface. See [`../05-ai/01-machine-readable-contract.md`](../05-ai/01-machine-readable-contract.md).

---

## D5 — Six page types, each with its own discipline

**Mechanism.** Reference, Concept, Guide, Tutorial, Recipe and Cheatsheet are distinct types
with distinct schemas, layouts and quality bars — not one template with different headings.

**Acceptance test.** A reader looking for syntax recall lands on a cheatsheet with devhints-grade
density; a reader looking for exact semantics lands on a reference page with full parameter
tables. Neither has to wade through the other.

**Why it matters.** Every competitor serves one or two of these well. Serving all six under one
taxonomy is the structural advantage, and it is why the same entity can be approached from
whichever direction the reader arrives.

---

## D6 — Provenance on every claim

**Mechanism.** Frontmatter `sources[]` entries link normative claims to primary sources —
specifications, RFCs, source code permalinks (commit-pinned), release notes. Rendered as a
citation list. Claims without sources cannot reach `status: published`.

**Acceptance test.** Any normative statement on a published page can be traced to a primary
source in one click, and that link is commit- or version-pinned where possible.

**Why it matters.** It is the difference between a reference and a blog. It is also what makes
the corpus *citable*, which is what makes it ground truth.

---

## D7 — The neglected past, documented deliberately

**Mechanism.** `lifecycle: current | maintenance | legacy | historical` as a first-class field,
with deliberate coverage tranches for ecosystems the industry still runs but no longer writes
about. Historical pages render with explicit framing and migration pointers.

**Acceptance test.** A developer maintaining a Perl 5 or Java 8 or AngularJS system finds
accurate, current-era documentation here that does not exist elsewhere any more.

**Why it matters.** Uncontested coverage of real, funded, production demand — while the
industry's own record of it decays.

---

## D8 — Honest coverage reporting

**Mechanism.** A public coverage map showing, per domain, how many entities are documented to
reference grade versus the known entity universe — including the gaps. Generated from the
corpus, not hand-maintained.

**Acceptance test.** A reader can see, before trusting us on a topic, whether we actually cover
it. A contributor can find the highest-value gap in under a minute.

**Why it matters.** Hidden gaps are how a reader's trust gets broken. Visible gaps are how a
project gets contributors.

---

## D9 — Openness as infrastructure

**Mechanism.** Content under CC BY-SA 4.0, code under Apache-2.0, the full corpus downloadable,
the API unauthenticated for reads, the schema public and versioned.

**Acceptance test.** A third party can mirror, fork, build a reader on, or ground a model in
the corpus without asking permission — and their attribution obligation is machine-readable.

**Why it matters.** Ground truth cannot be proprietary. W3Schools cannot be cited; MDN can.
Openness is not generosity here, it is the distribution strategy.

---

## What is explicitly *not* a differentiator

To keep the list honest:

| Not a differentiator | Why |
|---|---|
| "AI-powered" anything user-facing | Everyone claims it; it is a feature, not a position |
| Dark mode, nice typography, fast search | Table stakes. Required, not distinguishing |
| Breadth alone | DevDocs has more breadth today, cheaply |
| Volume of pages | Trivially gameable and actively harmful if quality drops |
| Being free | MDN, DevDocs, devhints and tldr-pages are all free |

---

## How the differentiators compound

D3 (one model) makes D4 (retrieval-first) cheap, because a uniform model chunks uniformly.
D1 (verification) and D6 (provenance) make D9 (openness) *valuable* rather than merely
permissive — an open corpus nobody trusts is worthless. D8 (honest coverage) is what makes D7
(the neglected past) legible as a strategy rather than looking like random gaps.

The order of construction follows from this: **model first, then provenance and verification,
then the machine surfaces, then volume.** Building volume before the model is the failure mode
this entire plan is arranged to prevent.

---

*Next: [Success metrics](04-success-metrics.md).*
