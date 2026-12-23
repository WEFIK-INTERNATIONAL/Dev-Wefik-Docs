# Licence compliance

> **Read this before touching any external source.** The rules here are not negotiable and not
> subject to deadline pressure. A licence violation in a corpus intended to be mirrored,
> downloaded and used to ground AI systems is not a local problem — it propagates into every
> downstream copy and cannot be recalled.

> **This document is engineering guidance written by engineers, not legal advice.** Before the
> first Mode B ingestion at scale, and before any commercial arrangement around the corpus, a
> qualified lawyer in the relevant jurisdiction reviews this policy and the registry. Treat the
> rules below as the floor, not as a legal opinion.

## The three questions, asked before every ingestion

1. **What is the licence?** Named, with an SPDX identifier, found at the source — not assumed
   from "it's on GitHub" or "it looks open".
2. **Is it compatible with CC BY-SA 4.0** (our content licence) **or CC0** (our code-sample licence)?
3. **What obligations attach, and are they mechanically satisfiable at scale?** An obligation we
   cannot automate is an obligation we will eventually breach.

If any answer is unclear, the source is **Mode D — reference only**. Unclear means no.

## Our outbound licences

| Material | Licence | Why |
|---|---|---|
| Prose, tables, structure | **CC BY-SA 4.0** | Share-alike keeps derived corpora open; attribution makes us citable |
| Code samples | **CC0 1.0** | Readers copy samples into proprietary code. A share-alike obligation on a five-line snippet is unenforceable, hostile, and makes us unusable in commercial work |
| Tooling, site, schemas | **Apache-2.0** | Permissive, with an explicit patent grant |
| Compat data | **CC0 1.0** | It is factual data; maximum reuse is the point, and it is how BCD became infrastructure |

Splitting prose from samples follows MDN's precedent, for MDN's reasons. It is the arrangement
that lets a reference be both open and practically usable.

## Compatibility matrix for inbound sources

| Inbound licence | Prose | Code | Data | Notes |
|---|---|---|---|---|
| **CC0 / public domain** | ✅ | ✅ | ✅ | Attribution as courtesy |
| **CC BY 4.0** | ✅ | ✅ | ✅ | Attribution required |
| **CC BY-SA 4.0** | ✅ | ⚠️ | ✅ | Prose fine. **Cannot** become CC0 samples |
| **CC BY-SA 2.5 / 3.0** | ⚠️ | ⚠️ | ✅ | One-way upgrade to 4.0 permitted by CC; verify per source |
| **MIT / BSD / Apache-2.0** | ✅ | ✅ | ✅ | Attribution + licence text retained |
| **GPL / AGPL** | ❌ | ❌ | ⚠️ | Copyleft on code; do not ingest code. Facts extracted by reading are Mode A |
| **CC BY-NC (any)** | ❌ | ❌ | ❌ | Non-commercial conflicts with open reuse |
| **CC BY-ND** | ❌ | ❌ | ❌ | No derivatives — adaptation is the whole operation |
| **Proprietary / all rights reserved** | ❌ | ❌ | ❌ | Mode D only |
| **Unlicensed** | ❌ | ❌ | ❌ | No licence means no permission |

**The ⚠️ rows require a human decision recorded in the registry**, not an engineer's judgement at
2am.

### The CC BY-SA → CC0 trap

A code sample adapted from CC BY-SA material **cannot** be released as CC0. Share-alike is
viral. So:

- Samples adapted from MDN or other BY-SA sources are marked `sample_licence: CC-BY-SA-4.0`
  per-sample, and render with that notice
- Samples we author from primary sources are CC0
- **Prefer authoring samples from primary sources.** It is almost always faster than tracking a
  per-sample licence exception, and it keeps the CC0 promise on the overwhelming majority of
  samples intact

This is the single most likely accidental violation in the project. The per-sample licence field
exists specifically to make it visible rather than silent.

## Facts versus expression

The legal foundation for Mode A, stated plainly:

- **Facts are not copyrightable.** That `Array.prototype.reduce` takes a callback and an optional
  initial value is a fact. That `EPERM` is errno 1 is a fact. That a header is cacheable is a fact.
- **Expression is copyrightable.** The specific sentences a vendor wrote to explain that fact are
  theirs.
- **Compilations can attract protection** through selection and arrangement — which is why we
  build our own taxonomy and arrangement rather than mirroring someone else's.

So: read the primary source, extract the facts, write our own expression, cite the source. This
is how every encyclopaedia and reference work has always operated.

**Where the line actually is, in practice:**

| Acceptable | Not acceptable |
|---|---|
| Reading a spec and writing the parameter table | Copying a vendor's parameter table wording |
| Documenting that a function throws `TypeError` | Reproducing their description of why |
| Writing a fresh example of the same API | Copying their example and renaming variables |
| Same ordering as the spec's own ordering | Reproducing a vendor's editorial ordering and headings |

The "renaming variables" row is the one that feels harmless and is not. Close paraphrase with
cosmetic changes is a derivative work, not original expression.

## Attribution obligations

For every source requiring attribution, the registry records the **exact text**, and it is
rendered:

- On the page, in a Sources section
- In the page's JSON (`provenance.sources[].attribution`)
- In every chunk derived from attributed content
- In the bundle's `ATTRIBUTION.txt`
- In the bulk export's manifest

Attribution must survive every projection. **A bundle that reaches a reader without its
attribution file is a licence breach**, and bundles are something we actively encourage people to
download — so this is checked in CI, not trusted to process.

## Specific sources

> **The table below is planning input, not verification.** Every entry in
> [`sources/registry.yaml`](../../sources/registry.yaml) currently carries
> `licence_verified: false`, which blocks citation. The licences named here are what we believe
> to be the case from public knowledge at planning time; a human must confirm each one against
> the source's own licence page before any page cites it. Applying this project's own standard to
> its own metadata is not optional.


| Source | Licence | Mode | Notes |
|---|---|---|---|
| **MDN prose** | CC-BY-SA 2.5+ | B | Adaptation permitted with attribution. Share-alike travels. **Prefer primary specs instead** — same facts, no obligations |
| **MDN browser-compat-data** | CC0 | C | Directly usable. Our principal browser compat input |
| **W3C / WHATWG specs** | W3C Document Licence / CC-BY | A | Primary source. Facts freely extractable |
| **IETF RFCs** | IETF Trust (BCP 78) | A | Quotation permitted; extensive reproduction restricted. Extract facts, quote sparingly |
| **tldr-pages** | CC0 | B | Directly usable. Excellent CLI example source |
| **Language specs** (ECMA, ISO) | Varies | A | ECMA-262 is freely available. ISO SQL is **paywalled — do not reproduce**; use freely-available implementation docs instead |
| **Open-source source code** | Project licence | A | Reading code to establish facts is Mode A. **Do not copy code** into samples unless the licence permits and attribution is given |
| **Stack Overflow** | CC BY-SA | D | Attribution chain is unverifiable at scale. Reference only |
| **W3Schools** | Proprietary | **D** | **Never ingest. Never paraphrase. Reference only** |
| **endoflife.date** | CC-BY / MIT (check per use) | C | Version and EOL data |
| **caniuse** | CC-BY 4.0 | C | Attribution required; BCD generally preferred |

> **ISO SQL note.** The ISO SQL standard is paywalled and may not be reproduced. SQL reference
> content is written from vendor implementation documentation (PostgreSQL, SQLite — both openly
> licensed) and from observed behaviour, with the divergences documented. This is a case where
> the "primary source" is legally unavailable and the approach has to be stated explicitly rather
> than improvised.

## Dependency licences

Software dependencies are checked in CI:

- **Allowed:** MIT, BSD-2/3, Apache-2.0, ISC, CC0, Unlicense, Zlib
- **Review required:** MPL-2.0, LGPL
- **Blocked:** GPL, AGPL, SSPL, BUSL, any non-commercial or "source available" licence
- SBOM generated per release

## Enforcement in CI

| Check | Fails on |
|---|---|
| `sources` resolution | Any `sources[].id` not in the registry |
| Attribution presence | Any page citing an attribution-requiring source without rendered attribution |
| Sample licence consistency | A CC0-marked sample on a page whose only source is share-alike |
| Bundle attribution | A bundle built without `ATTRIBUTION.txt` |
| Mode D guard | Any `sources[].id` whose registry mode is `reference-only` |
| Dependency licences | A blocked licence in the lockfile |

The **Mode D guard** is the important one: it makes it mechanically impossible to cite
W3Schools or Stack Overflow as a source for a published claim, even by accident, even under
deadline, even by a well-meaning agent that found the fact there.

## If a violation is discovered

1. **Unpublish immediately** — `status: archived`, removed from index, API and exports
2. Determine scope: every page touched by the same source or mapping
3. Re-author from a clean source, or remove
4. Purge from bundles and exports; publish corrected exports
5. Notify the rights holder if they raised it; record the resolution in `adr/`
6. Fix the process gap that allowed it — a violation that was possible will recur

Speed matters more than face here. The corpus is mirrored and downloaded; every hour a violation
stays live is more copies in the world.

## Contributor obligations

Every PR asserts, via the PR template, that contributed content is the contributor's own work or
properly licensed and attributed. The DCO applies. See
[`../../CONTRIBUTING.md`](../../CONTRIBUTING.md).

---

*Next: [Source registry](02-source-registry.md).*
