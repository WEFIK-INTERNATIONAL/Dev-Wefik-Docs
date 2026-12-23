# Taxonomy

The taxonomy is a **public interface**. It appears in URLs, in the API, in bundle names and in
every consumer's index. Changes are expensive. Design it slowly, change it rarely, and record
every change in an ADR.

## Structure

```
domain / topic / subtopic / … / entity
```

- **Domain** — one of eleven. Closed set. ADR to change.
- **Topic** — a tree beneath each domain, defined in [`../../taxonomy/topics.yaml`](../../taxonomy/topics.yaml)
- **Entity** — the leaf; a documentable thing

Example paths:

```
languages/python/stdlib/collections#Counter
web-platform/css/layout/flexbox#align-items
protocols/http/headers#Cache-Control
data/postgresql/functions/aggregate#percentile_cont
systems/linux/syscalls#epoll_wait
infrastructure/kubernetes/workloads#Deployment.spec.strategy
```

## Design rules

**T1 — Depth ≤ 5 levels including domain.** Deeper means the taxonomy is doing a job that
belongs to tags or relationships. Readers cannot hold more than that in their head, and neither
can a breadcrumb.

**T2 — One parent only.** The tree is a tree. Cross-cutting membership is expressed with tags
and `related[]`, never a second parent. Multi-parent hierarchies are unmaintainable and make
URLs ambiguous — and URLs are forever.

**T3 — Mirror the source's own structure where one exists.** If a language organises its stdlib
into modules, use those module names. Inventing a "better" structure than the upstream's breaks
reader expectations and makes mapping to primary sources manual forever.

**T4 — Topic names are lowercase, hyphenated, stable.** `error-handling`, not `Error Handling`
or `errors`. Entity names preserve upstream casing exactly: `Array.prototype.reduce`,
`epoll_wait`, `Cache-Control`.

**T5 — No marketing names.** The topic is `data/postgresql`, not `data/the-worlds-most-advanced-database`.
Vendor product naming changes; we do not follow it into our URLs.

**T6 — Version is not a taxonomy level.** `languages/python/stdlib/...`, never
`languages/python/3.12/stdlib/...`. Version lives in `compat`. See
[`06-versioning-and-compat.md`](06-versioning-and-compat.md).

T6 is the one most likely to be violated under pressure, and the most expensive to undo, because
reversing it means rewriting every URL in the corpus.

## The eleven domains

| Slug | Domain | Staleness class |
|---|---|---|
| `languages` | Languages | 180d |
| `web-platform` | Web platform | 180d |
| `runtimes` | Runtimes and engines | 180d |
| `frameworks` | Frameworks and libraries | 90d |
| `data` | Data and databases | 180d |
| `protocols` | Protocols and formats | 365d |
| `systems` | Operating systems and low-level | 365d |
| `infrastructure` | Infrastructure and operations | 90d |
| `security` | Security | 90d |
| `cs` | Computer science | 365d |
| `practice` | Engineering practice | 365d |

Staleness class drives automatic re-verification; see
[`../01-architecture/02-content-pipeline.md`](../01-architecture/02-content-pipeline.md).

## Tags

Tags are the **cross-cutting** dimension the tree cannot express. Controlled vocabulary in
[`../../taxonomy/tags.yaml`](../../taxonomy/tags.yaml) — free-text tags are rejected by CI,
because an uncontrolled tag vocabulary becomes noise within a quarter.

Tag families:

| Family | Examples |
|---|---|
| `concern:` | `concern:performance`, `concern:security`, `concern:accessibility`, `concern:memory` |
| `paradigm:` | `paradigm:functional`, `paradigm:async`, `paradigm:oop` |
| `task:` | `task:parsing`, `task:auth`, `task:serialization`, `task:testing` |
| `audience:` | `audience:beginner`, `audience:intermediate`, `audience:advanced` |
| `platform:` | `platform:linux`, `platform:windows`, `platform:browser`, `platform:mobile` |
| `status:` | `status:deprecated`, `status:experimental`, `status:stable` |

## Difficulty

A declared, single value per page, from [`../../taxonomy/difficulty.yaml`](../../taxonomy/difficulty.yaml):

| Level | Assumes |
|---|---|
| `foundational` | Can program; no knowledge of this domain |
| `working` | Uses this domain daily; needs specifics |
| `deep` | Needs internals, edge cases, guarantees |
| `specialist` | Needs spec-level precision, implementation detail |

Difficulty is about **assumed prior knowledge**, not about how hard the topic is in the abstract.
`foundational` does not mean simplified or dumbed down; it means we do not assume context.

## Targets

Targets are the things compatibility is asserted against. Declared in
[`../../taxonomy/targets.yaml`](../../taxonomy/targets.yaml) with:

- Canonical ID (`node`, `python`, `postgresql`, `chrome`, `linux-kernel`)
- Display name
- Version scheme (`semver`, `calver`, `numeric`, `named`)
- Version ordering rules — so `3.10 > 3.9` is computed correctly and not lexically
- Current and supported version ranges
- Upstream source for version data

Version ordering has to be declared because `3.10 > 3.9` is false under string comparison and
true under every scheme we actually use. Getting this wrong silently corrupts every compat
filter and every "is this true for my version" query — the exact feature that distinguishes us.

## URL mapping

```
Page URL:    /{domain}/{topic-path}/{page-slug}/
Raw MD:      /{domain}/{topic-path}/{page-slug}.md
API:         /api/v1/pages/{type}/{domain}/{topic-path}/{page-slug}
Entity:      /api/v1/entities/{domain}/{topic-path}%23{entity-name}
```

Page type does **not** appear in the human URL — a reader looking up
`/languages/python/stdlib/collections/counter/` does not care that it is typed `reference`
internally. Type is in frontmatter, in the API, and in search filters.

## Governance

| Change | Requires |
|---|---|
| New entity | Nothing — normal authoring |
| New topic (leaf) | Domain owner approval |
| New subtopic tree | Domain owner approval + taxonomy PR |
| Rename a topic | ADR + redirect entry |
| New domain | ADR + maintainer consensus |
| New tag | Taxonomy PR |
| New tag family | ADR |
| New target | Taxonomy PR with version scheme and upstream source |

Every rename produces a permanent redirect in `content/_redirects.yaml`. We do not break URLs.
Someone, somewhere, has bookmarked it or cited it, and a 404 on a reference you cited is exactly
the decay we exist to fight.

---

*Next: [Page types](02-page-types.md).*
