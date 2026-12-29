# Licence review — the human gate before publishing

Most sources need **no** licence review to be cited. Under ADR-0017 a **Mode A** source is cited as
authority in our own words with a pinned section reference (`pinned_ref`); it reproduces nothing, and
copyright does not restrict citation. So ECMA-262, the IETF RFCs, CPython, POSIX, the WHATWG and W3C
standards and the PostgreSQL docs are cited freely — their accuracy is gated by `pinned_ref` (FM004),
not by a licence.

A person reads a licence only before a page **reproduces** a source — **Mode B** (adapted or reproduced
text) or **Mode C** (imported data). For those, open the licence, confirm the terms, and set
`licence_verified: true` with your handle and date (`wefik sources check` / `LC002` enforce this). **An
agent must never set that flag** — it means a human read the licence; setting it from a tool is exactly
the fabricated verification this project exists to avoid.

This worksheet lists every reproduction-mode source, ordered by how many pages it unblocks. Counts are
pages that cite the source today (`sources[]` or a compat row).

## Review these — they reproduce source data or text

| # | Source | Mode | Pages | Licence file | Claimed | Answer in a minute |
|---|--------|:----:|------:|--------------|---------|--------------------|
| 1 | `bcd` | C | 252 | https://github.com/mdn/browser-compat-data/blob/main/LICENSE | CC0-1.0 | Does the LICENSE dedicate the data to the public domain under CC0-1.0, with no attribution required? |
| 2 | `rustdoc-nightly-core` | C | 108 | https://github.com/rust-lang/rust (LICENSE-APACHE, LICENSE-MIT) | MIT OR Apache-2.0 | Does Rust's licence permit redistributing std signature/stability facts extracted from rustdoc JSON? (Permissive — should clear in a minute.) |
| 3 | `endoflife-date` | C | 0 | per dataset — confirm | unconfirmed | When a page cites it: does the dataset's own licence (not just the site) permit redistributing the version facts? |
| 4 | `tldr-pages` | B | 0 | https://github.com/tldr-pages/tldr/blob/main/LICENSE.md | CC0-1.0 | When a page adapts it: does the LICENSE dedicate the pages to the public domain under CC0-1.0? |
| 5 | `mdn` | B | 0 | https://developer.mozilla.org/docs/MDN/Writing_guidelines/Attrib_copyright_license | CC-BY-SA prose, CC0 code | ⚠ Share-alike on prose — prefer authoring from the primary spec. Confirm the exact CC version and that adapted prose must carry CC-BY-SA, not CC0. |

`bcd` (252 pages) and `rustdoc-nightly-core` (108 pages) are the reproduction sources that gate content
today; both licences are permissive (CC0; MIT OR Apache-2.0) and should clear in a minute each. Clearing
`bcd` is the sole remaining licence step for the **123 machine-ready** JS pages (`wefik publishable`
confirms the count and names `bcd`); the Rust pages that cite `rustdoc-nightly-core` need both that tick
and a human accuracy pass before they publish. The other three reproduce nothing yet — review each when its first
page cites it, not before.

## Cite freely — no licence review needed (ADR-0017)

Mode A: cited as authority, our own text, a pinned section reference. No `licence_verified` is needed to
cite them — only an accurate `pinned_ref` (FM004):

`ecma262`, `rfc`, `whatwg`, `w3c`, `posix`, `cpython`, `postgresql-docs`, `go-stdlib` (reading `go doc`
to establish signatures is citation, not reproduction — unlike Rust's rustdoc-JSON *data* import above).

POSIX and ECMA-262 are not open-licensed and never will be — which is exactly why forcing a licence
review before *citing* them was the category error ADR-0017 corrects. We quote nothing from them; we
cite a clause by number and write our own words.

## Never a source — do not review as one

`w3schools`, `stackoverflow`, `devdocs` are Mode D (reference-only; CI rejects them as sources via
LC001). The RFC-0004 software (`pyodide`, `sqlite-wasm`, `codemirror`, `jetbrains-mono`) are shipped
artifacts, not sources of text — their notices are a packaging concern, handled when RFC-0004 is
decided.

## Recording a decision

For each reproduction-mode source you confirm, in `sources/registry.yaml` set `licence_verified: true`,
`verified_by: <your handle>`, `verified_on: <date>`, and fill `attribution_required` /
`attribution_text` / `share_alike` from what you read. Re-verify annually — an upstream licence can
change.
