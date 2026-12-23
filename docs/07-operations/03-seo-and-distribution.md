# Distribution and discovery

How people and systems find the corpus. The order of this document reflects the order of
importance, which is not the order most projects assume.

## Position

We do not write for search engines. We write correct, well-structured content and ensure it is
*technically discoverable*. Content written to rank is content written for nobody, and it is the
exact failure mode that filled the technical web with "The Ultimate Guide To…" pages.

The distribution strategy is: **be the thing worth citing, and make citing easy.**

## Channels, in order of expected long-term value

### 1. AI systems and retrieval tooling — the primary bet

A growing share of lookups never touch a search results page. Being the grounding source for
assistants is more valuable than ranking first, because it reaches the reader at the moment of the
question.

What makes this work is in [`../05-ai/01-machine-readable-contract.md`](../05-ai/01-machine-readable-contract.md):
bulk export, `llms.txt`, chunk manifest, MCP server, AI crawlers welcomed.

**We do not block AI crawlers.** Blocking them would contradict the entire strategy. We make the
cooperative path — the bulk export — easier than crawling, which is the only enforcement that
actually works.

### 2. Organic search

Earned through structure, not optimisation:

- Semantic HTML, correct heading hierarchy
- Fast, static, crawlable, no JS requirement
- `sitemap.xml`, split per domain
- JSON-LD: `TechArticle`, `APIReference`, `HowTo`, `FAQPage` where genuinely applicable
- Canonical URLs; permanent redirects on every move
- Descriptive titles and meta descriptions generated from `title` and `summary`

**What we will not do:** keyword stuffing, doorway pages, content written for query volume rather
than reader need, thin pages created to capture long-tail terms, or any "programmatic SEO" pattern
that generates pages without verified content behind them.

The last one deserves a line of its own, because it is the precise temptation this project
creates: we have a structured corpus and could trivially generate 100,000 permutation pages. That
is coverage inflation with an SEO justification attached, and it breaks the anti-metrics.

### 3. Direct and word of mouth

Developers recommend references they trust. This is earned by the quality bar and nothing else.
The `/coverage` page is a recruiting tool for contributors; the correction changelog is a trust
signal for readers.

### 4. Mirrors and forks

Actively encouraged. The bulk export, open licence and schema make a mirror straightforward.

A mirror is a distribution channel *and* an insurance policy: the corpus cannot be lost or
captured if copies exist. We publish mirroring instructions rather than tolerating mirrors.

### 5. Integrations

| Integration | Value |
|---|---|
| Editor extensions (VS Code, JetBrains, Neovim) | Lookup without leaving the editor — highest-value integration available |
| Dash/Zeal docsets | Existing offline reader install base |
| CLI (`wefik <query>`) | Terminal-native lookup |
| MCP server | Agent-native |

The editor extension is where a reference becomes a habit, and habit is what makes a reference
infrastructure. It is a Phase 3 item because it requires the API and offline bundles to be stable
first — shipping it early against a changing contract would produce a bad first impression in the
one place that matters most.

### 6. Community presence

Honest participation: answering questions where the answer is a page, accepting corrections
publicly, documenting what we do not cover. Not: promotional posting, engagement farming, or
drive-by link dropping, which damages credibility faster than it builds traffic.

## Structured data

JSON-LD on every content page, generated from frontmatter:

```json
{
  "@context": "https://schema.org",
  "@type": "TechArticle",
  "headline": "Array.prototype.reduce()",
  "description": "Calls a reducer function on each element of an array...",
  "dateModified": "2026-11-14",
  "author": { "@type": "Organization", "name": "WEFIK Dev Docs" },
  "license": "https://creativecommons.org/licenses/by-sa/4.0/",
  "isBasedOn": [{ "@type": "CreativeWork",
                  "url": "https://tc39.es/ecma262/#sec-array.prototype.reduce" }],
  "proficiencyLevel": "Intermediate"
}
```

`isBasedOn` carries our provenance into the structured-data layer, which is the standards-based
way of saying "here is what this is derived from". `dateModified` reflects `last_verified`, not
the last typo fix — currency of the *claims*, not of the file.

## Feeds

- `/feed.xml` — all new and updated pages
- `/{domain}/feed.xml` — per domain
- `/changelog/feed.xml` — corrections

## Canonicalisation

- One canonical URL per page, forever
- `.md` variants carry `Link: rel="canonical"` to the HTML
- API responses carry `canonical_url`
- Redirects are permanent (308), recorded in `content/_redirects.yaml`
- **No URL is ever reused for different content.** A citation that silently starts pointing at
  something else is worse than a 404

## Measuring distribution

| Signal | Why it matters |
|---|---|
| Corpus downloads and API consumers | Machine adoption — the primary bet |
| External citations by tools, papers, docs | Becoming infrastructure |
| Mirrors | Resilience and reach |
| Editor extension installs | Habit formation |
| Search impressions and clicks | Reported, never targeted |

**External citation is the metric that matters most.** When another reference cites us the way we
cite specifications, the strategy has worked.

---

*Next: [Community](04-community.md).*
