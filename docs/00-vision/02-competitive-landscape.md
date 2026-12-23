# Competitive landscape

An honest assessment of what already exists. The purpose of this document is not motivation —
it is to prevent us from rebuilding something that already works, or assuming a weakness that
is not actually there.

Read this before proposing any feature. Several "obvious" ideas have already been tried by
these projects and abandoned for reasons worth knowing.

---

## MDN Web Docs

**What it is.** The reference for the web platform: HTML, CSS, JavaScript, DOM and Web APIs.
Originally Mozilla's, now with broad industry participation. Content is openly licensed
(CC-BY-SA for prose, CC0 for code samples) and the corpus lives in a public repository.

**What it does better than anyone.**
- Depth and accuracy on web platform APIs, built over two decades
- `browser-compat-data` (BCD) — a genuinely excellent machine-readable compatibility dataset,
  maintained separately and consumed by tools across the industry
- Editorial standards and a real review culture
- Institutional trust: it is the citable source for the web platform

**Where it is weak or absent.**
- **Scope.** It is the *web platform* reference. Languages other than JavaScript, databases,
  protocols below HTTP, operating systems, infrastructure, build tooling, CS fundamentals —
  essentially absent, and correctly so given its charter
- Currency signalling on prose is inconsistent — BCD is dated, the surrounding guide text often is not
- Learning paths exist but are not its strength
- Structure is page-oriented; chunk-level self-sufficiency for retrieval was never a design goal

**What we take.** The compatibility-as-data idea, in generalised form. BCD proves the model
works; nobody has applied it beyond browsers. Our `compat` block is BCD's lesson extended to
runtimes, language versions, database engines and OS releases.

**What we must not do.** Compete head-on on web API depth in year one. We cross-reference MDN
and focus our web-platform effort on what it under-serves: HTTP semantics in depth, browser
behaviour under failure, and the CSS/layout *concept* layer.

---

## DevDocs

**What it is.** An aggregator that scrapes ~500 documentation sets, normalises them into a
fast, keyboard-driven, offline-capable reader with unified search.

**What it does better than anyone.**
- Instant search across many ecosystems — still the fastest lookup experience available
- Offline access, properly implemented, years before it was fashionable
- Keyboard-first UX that respects expert users
- Breadth, achieved cheaply through scraping rather than authoring

**Where it is weak or absent.**
- **No unification of the content model.** Each doc set keeps its upstream structure, so a
  Python function page and a Rust function page look and behave nothing alike
- **No verification layer.** Quality is exactly the upstream's quality; errors propagate
- **Staleness is invisible.** A scraped set may be months behind with no signal to the reader
- No cross-source compatibility view, no concept layer, no learning material
- No API for third parties to build on; no provenance metadata beyond "source: X"

**What we take.** The UX bar for search and offline. If our lookup is slower than DevDocs, we
have failed at the thing developers actually do most. Our performance budget is set against it.

**What we must not do.** Scrape-and-mirror. It is the cheap path to breadth and it structurally
forecloses everything we are trying to build — you cannot verify, re-chunk or unify what you do
not author.

---

## devhints.io

**What it is.** A curated collection of one-page cheatsheets, hand-written, beautifully dense.

**What it does better than anyone.**
- Information density per screen — genuinely best in class
- The "I know this, remind me of the syntax" use case, served perfectly
- Visual design: scannable multi-column cards, no chrome, no ceremony

**Where it is weak or absent.**
- Intentionally shallow — a memory aid, not a reference
- Maintenance is sparse; many sheets are years stale with no indication
- Narrow coverage, driven by author interest rather than systematic mapping
- No structure beyond the page; not machine-consumable in any useful way

**What we take.** The cheatsheet as a genuine page type with its own layout discipline, not a
degraded reference page. Also the density standard: our cheatsheet layout is measured against
devhints and must not be worse.

---

## W3Schools

**What it is.** The highest-traffic beginner-facing web tutorial site, with inline "try it"
editors and a flat, simple structure.

**What it does better than anyone.**
- Reach and search visibility — for many queries it is the first result
- Zero-friction onboarding: a beginner lands and immediately sees runnable code
- Simple, consistent page structure a novice can navigate without instruction

**Where it is weak or absent.**
- **Accuracy and currency.** Long-standing reputation for teaching outdated or subtly wrong
  patterns; corrections are slow
- **Proprietary.** Content is not openly licensed and is not citable
- No depth, no provenance, no versioning, no compatibility data
- Teaches patterns the industry then spends years unteaching

**What we take.** The lesson about *onboarding friction*, nothing else. A beginner should reach
working code fast. Our Tutorial page type exists to serve that need correctly.

> **Hard constraint.** W3Schools content is proprietary. It is a reference point for *scope*
> and *audience expectations* only. Do not ingest it, do not paraphrase it, do not use it as a
> source for any claim. See [`../03-ingestion/01-license-compliance.md`](../03-ingestion/01-license-compliance.md).

---

## Others worth knowing

| Project | Relevance |
|---|---|
| **Stack Overflow** | The de facto recipe layer. Decaying: answer currency is unmanaged, and traffic is collapsing as AI intermediates. Licensing (CC BY-SA, with attribution obligations) makes direct reuse hazardous. Our Recipe type targets this gap |
| **caniuse.com** | Compatibility data done well for the web. Same lesson as BCD. Our `compat` block generalises it |
| **tldr-pages** | Community CLI examples, CC0, excellent model for community-scalable content. A genuinely usable source — see the source registry |
| **cppreference / cplusplus.com** | Proof that volunteer-maintained deep reference works for a single large language. Also proof of how hard it is to sustain |
| **Roadmap.sh** | Owns "what should I learn next" visually. We do not compete; we are the destination its arrows point to |
| **Official vendor docs** | Always the primary source for their own product. We cite them, cross-link them, and add the cross-ecosystem view they cannot |
| **Wikipedia / Wikibooks** | The governance and provenance model to study. Citations, talk pages, neutral point of view, visible disputes. Our governance borrows heavily |
| **Dash / Zeal** | Offline doc readers. Our offline bundle format should be consumable by them where practical |

---

## Where the actual opening is

Plotting the field on two axes — *breadth of domain* against *structural rigour* — the
quadrants fill in like this:

- **Broad + unstructured**: DevDocs, blog-sphere, AI summaries
- **Narrow + rigorous**: MDN, cppreference, vendor docs
- **Narrow + light**: devhints, tldr-pages
- **Broad + rigorous**: *empty*

That empty quadrant is the thesis. It is empty because it is expensive, not because it is
unwanted — which means the moat, if we build it, is the corpus itself.

Three specific openings, in order of how winnable they are:

1. **Machine-readability.** Nobody has shipped a serious retrieval-first contract: stable chunk
   identity, per-chunk provenance, scope metadata, bulk export, a documented API. This is a
   design problem more than a volume problem, which means it is winnable in months.
2. **Currency signalling.** Showing last-verified dates and version scope is cheap to implement
   and almost universally absent. It is the single highest trust-per-engineering-hour feature
   available.
3. **The neglected middle and the neglected past.** Databases, protocols, systems, build
   tooling, legacy ecosystems. Real demand, thin or decaying coverage, no incumbent.

Depth on web platform APIs is **not** on that list. That fight is unwinnable now and
unnecessary — MDN already does it well, openly, and we can link to it.

---

*Next: [Differentiators](03-differentiators.md).*
