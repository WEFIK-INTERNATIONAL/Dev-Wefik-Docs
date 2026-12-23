# Offline and portable archives

DevDocs proved that offline documentation is not a niche feature — it is how a significant share
of developers prefer to work: on planes, on bad hotel wifi, in air-gapped environments, in
regions where bandwidth is expensive, and simply because local is faster than any network.

Offline is also a **strategic** property. A corpus that can be fully downloaded cannot be taken
away, enshittified or paywalled later, by us or by anyone who acquires us. That is part of what
makes it credible as ground truth.

## Three offline surfaces

| Surface | What it is | For whom |
|---|---|---|
| **PWA cache** | Service worker caches visited pages + a core shell | Casual readers |
| **Domain bundles** | Downloadable per-domain archives | Developers who want a domain offline |
| **Full corpus** | The entire thing, one file | Mirrors, tools, researchers, AI systems |

## 1. PWA cache

- Installable, with an app manifest
- Service worker: cache-first for visited content, stale-while-revalidate for the shell
- The Tier 1 search index is cached, so **offline search works** — this is the feature that
  makes offline genuinely useful rather than a technicality
- Cache budget respects the reader's storage; eviction is LRU with pinning for explicitly saved pages
- A visible indicator shows what is available offline and its age

**Staleness rule.** Cached pages display their cache date *and* their `last_verified` date. An
offline reader must never be unable to tell that they are reading something old. This is where
offline usually goes wrong — a silently stale cache is worse than being told you are offline.

## 2. Domain bundles

One bundle per domain, generated nightly, served from R2.

```
/api/v1/bundles/languages-python.zst       content + assets + index
/api/v1/bundles/languages-python.json      manifest: size, pages, built_at, checksum
/api/v1/bundles/index.json                 all bundles
```

Each bundle contains:
- Rendered HTML and raw Markdown for every page in the domain
- Structured JSON for every page
- A Pagefind index scoped to the domain
- Compat data for the domain's entities
- The attribution and licence manifest — **required**, since bundles travel away from the site
  and must carry their obligations with them

Target: a typical domain bundle under 50 MB compressed. If one exceeds it, the domain is
sub-split by topic rather than being made unusable on a mobile connection.

## 3. Full corpus export

```
/api/v1/export/corpus.jsonl.zst
/api/v1/export/chunks.jsonl.zst
/api/v1/export/manifest.json     checksums, counts, schema version, build id
```

Published nightly, checksummed, with the schema version stamped. The manifest is what makes
incremental mirroring possible: a mirror fetches it, compares hashes, and pulls only what moved.

## Interop with existing readers

Where practical, bundles are also emitted in formats existing offline readers understand:

- **Dash/Zeal docset** — SQLite index plus HTML, a well-documented format with real install base
- **DevDocs-compatible JSON** — if their format is stable enough to track

This is deliberately *not* a priority for Phase 0–1, and it is deliberately not a blocker. It is
listed because the instinct to build our own reader app first is wrong: meeting readers in the
tools they already use is cheaper and reaches further than asking them to install ours.

## Constraints on content from offline support

Offline capability imposes real constraints on authoring, and they are worth stating because they
are easy to violate accidentally:

1. **No content may depend on a network call to render.** Compat tables, examples, diagrams — all
   baked at build time.
2. **No content may depend on a third-party embed.** No CodePen frames, no YouTube embeds, no
   remote images. Illustrations are committed SVG.
3. **Cross-references must degrade.** A link to a page outside the downloaded bundle shows as an
   external link rather than appearing broken.
4. **Search must work from static assets alone.** This is why Tier 1 search is permanent and why
   it indexes the built output rather than depending on a service.

These are the same constraints that produce a fast, crawlable, JS-free site. Offline support and
performance pull in the same direction, which is the main reason both are affordable.

## Verification

- CI builds a bundle and asserts that a scripted lookup task set succeeds **with the network
  disabled**
- Bundle checksums verified post-upload
- A quarterly manual test: fresh device, install PWA, go offline, answer ten questions

If the scripted offline task set fails, the deploy is blocked. Offline is a tested property, not
a claim in a README.

---

*Architecture section complete. Next: [Content model](../02-content/00-content-model.md).*
