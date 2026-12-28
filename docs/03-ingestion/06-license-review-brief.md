# Licence review brief

> **What this is.** The worksheet for the human licence review that
> [`sources/registry.yaml`](../../sources/registry.yaml) and [licence compliance](01-license-compliance.md)
> require. Every source in the registry is `licence_verified: false`, which means `wefik sources check`
> **blocks** it: no published page may cite a source until a person opens its licence, confirms the terms,
> and records the decision. Work through this source by source, top tier first.

> **This is engineering guidance, not legal advice.** As [licence compliance](01-license-compliance.md)
> says, before the first Mode B ingestion at scale a qualified lawyer reviews the policy and the registry.
> Treat the steps below as the floor, not a legal opinion.

## Clearing one source

For each entry in [`sources/registry.yaml`](../../sources/registry.yaml):

1. **Find the licence.** Open its `licence_url` (or the licence at `url`) and name it with an SPDX
   identifier. "It is on GitHub" is not a licence, and a `LICENSE` file at a repository root often does
   not govern the documentation under `docs/`.
2. **Answer the three questions** from [licence compliance](01-license-compliance.md): what is the
   licence; is it compatible with CC BY-SA 4.0 (prose) or CC0 (code samples); what obligations attach, and
   can we satisfy them mechanically at scale.
3. **Check the compatibility matrix** in that same document. A ⚠️ row is a decision you record, not one an
   engineer makes under deadline.
4. **Record the decision in the entry:**

   | Field | Set it to |
   |---|---|
   | `licence_claimed` | the confirmed SPDX id — correct the seed guess if it was wrong |
   | `permitted_use` | the uses the licence actually allows (`adapt`, `quote`, `data`, `redistribute`, `reference-only`) |
   | `attribution_required` / `attribution_text` | whether attribution is required, and the exact text |
   | `share_alike` | `true` or `false` |
   | `licence_verified` | `true` |
   | `verified_by` / `verified_on` | your handle and the date, `YYYY-MM-DD` |

5. **When anything is unclear, stop.** Leave it `mode: D` and `licence_verified: false`. Unclear means no.

Record the attribution strings where [attribution](05-attribution.md) expects them.

## Priority order

Review top-down. The first tier unblocks content that already exists in `main`.

| Tier | Sources | Why |
|---|---|---|
| **1 — unblocks drafted content** | `ecma262`, `bcd` | The nine Array reference pages merged to `main` cite these two. No content page publishes until both are cleared. |
| **2 — the next domains** | `rfc`, `cpython`, `postgresql-docs`, `whatwg`, `w3c` | Primary sources for protocols, Python, SQL and the web platform. |
| **3 — corpora, higher care** | `mdn`, `tldr-pages`, `endoflife-date`, `posix` | Mode B/C adaptation and data; `mdn` is the single highest-risk entry. |
| **4 — reference-only** | `w3schools`, `stackoverflow`, `devdocs` | Mode D. Nothing to clear — confirm each stays Mode D. `wefik sources check` already rejects them as sources. |
| **5 — RFC-0004 software** | `pyodide`, `sqlite-wasm`, `codemirror`, `jetbrains-mono` | Not sources of text. Review only if the code-execution RFC is accepted. |

## Tier 1 — clear these to publish the first pages

### `ecma262` — ECMAScript Language Specification

- **Licence to confirm:** the copyright and software-licence section at `tc39.es/ecma262/`. The seed note
  is *"Ecma-International-copyright-notice — NOT confirmed as an open licence"* — so treat it as unknown
  until read.
- **Our use is Mode A.** We read the spec, write our own prose, and cite section numbers (for example
  "ECMA-262 §23.1.3.21"); we do **not** reproduce spec text. Confirm the terms permit reading and section
  citation for that use.
- **Record:** `permitted_use` to what it allows (expected at most `quote`, `data` — we do not need to
  `adapt` spec text); the exact `attribution_text` if any; `share_alike`; then `licence_verified: true`.
- Mode A section-citation without reproduction is low-risk, but the confirmation must exist before the
  first page citing `ecma262` publishes.

### `bcd` — MDN browser-compat-data

- **Licence to confirm:** its `LICENSE` file on GitHub. Seed guess: **CC0-1.0**.
- **Our use is Mode C** — we import the compat data as data. If CC0 is confirmed this is the simplest
  entry: `permitted_use: [adapt, data]`, `attribution_required: false`, `share_alike: false`.
- **Record:** confirm CC0-1.0, then `licence_verified: true`.
- Separate concern: every drafted compat row currently reads `source: bcd` with best-estimate versions.
  Those still need the per-row check against BCD that each page's banner calls for — that is *content*
  verification, not this *licence* clearance.

## Tier 2 and 3 — in brief

Each line is the one thing its registry `notes` asks you to confirm.

| Source | Seed licence | Confirm |
|---|---|---|
| `rfc` | IETF-Trust-BCP78 | The extent of quotation BCP 78 permits (it distinguishes quotation from reproduction, and is revised periodically). |
| `cpython` | PSF-2.0 | Reading code for facts is Mode A; **copying** code into a sample is not, and needs its own check and attribution. |
| `postgresql-docs` | PostgreSQL licence | Whether the project licence covers the **documentation**, not only the software — the practical primary source for SQL, since ISO SQL is paywalled. |
| `whatwg` | CC-BY-4.0 | Per standard, not once for all — confirm the licence on each spec cited. |
| `w3c` | W3C-Document-Licence | Which W3C document licence applies to the specific report, and that the document licence (not the software licence) is the one in play. |
| `posix` | proprietary, free to read | The terms of the online edition. Plan: extract facts under Mode A and cite section numbers, reproducing nothing. |
| `mdn` | CC-BY-SA + CC0 samples | ⚠ **Highest-risk entry.** The exact CC-BY-SA version **and** the separate CC0 treatment of code samples. Share-alike prose means a sample adapted from it cannot ship as CC0. Prefer authoring from the primary spec, which has the same facts and no obligations. |
| `tldr-pages` | CC0-1.0 | Confirm CC0; adapt into the recipe type, never republish as-is. |
| `endoflife-date` | unconfirmed | The site content and the underlying data may be licensed differently — confirm both. |

## Tier 4 — reference-only (nothing to clear)

`w3schools` (proprietary), `stackoverflow` (CC-BY-SA, but per-answer attribution is unverifiable at scale),
`devdocs` (an aggregator — the licence belongs to each upstream, not to it). Confirm each stays `mode: D`.
The Mode D guard rejects them as sources, so the refusal is enforced, not remembered.

## Tier 5 — RFC-0004 software (defer unless the RFC is accepted)

These are shipped binaries, not sources of text. Review only if the code-execution RFC proceeds.

| Source | Seed licence | Obligation to confirm |
|---|---|---|
| `pyodide` | MPL-2.0 | MPL-2.0 §3.2 (tell users where the source is); PSF-2.0 clause 3 (a brief summary of changes); the bundled Emscripten library notices. |
| `sqlite-wasm` | public domain + Apache-2.0 | Apache-2.0 §4(b) (a notice in changed files); the package's third-party notices. |
| `codemirror` | MIT | Spread across several packages, each with its own licence file — confirm all of them. |
| `jetbrains-mono` | OFL-1.1 | No reserved font name in the copyright line; the licence text ships with the files, as `public/licences/` does for Inter. |

## After verification

An entry at `licence_verified: true` is re-verified annually and `verified_on` refreshed — upstream
licences change, and a source that was open when it was ingested does not stay open by promise. When a
verified licence later turns out to block pages, the registry's review note points to the per-source
"what do we have to fix" lookup.
