# Licence review — the human gate before publishing

Every source in `sources/registry.yaml` is `licence_verified: false`. No published page may cite a source
until a person opens its licence, confirms the terms, and sets `licence_verified: true` with their handle
and date (`wefik sources check` / `LC002` enforce this). **An agent must never set that flag** — it means a
human read the licence; setting it from a tool is exactly the fabricated-verification this project exists
to avoid. This runbook is the worksheet: for each source, the licence file, the obligation, how many pages
it unblocks, and a yes/no you can answer in under a minute.

Order is by impact, with `bcd` and `cpython` first because the generator depends on them and they are the
cheapest reviews. Counts are pages that cite the source today (`sources[]` or a compat row).

## Do these first — they unblock almost the whole corpus

| # | Source | Pages | Licence file | Claimed | Obligation if confirmed | Answer in a minute |
|---|--------|------:|--------------|---------|-------------------------|--------------------|
| 1 | `bcd` | 200 | https://github.com/mdn/browser-compat-data/blob/main/LICENSE | CC0-1.0 | None (public-domain dedication) | Does the LICENSE dedicate the data to the public domain under CC0-1.0, with no attribution required? |
| 2 | `cpython` | 46 | https://github.com/python/cpython/blob/main/LICENSE | PSF-2.0 | Keep the PSF notice; we read code to establish facts, we do not copy it | Does PSF-2.0 permit reading CPython to establish facts (signatures, values) without copying its code into our pages? |
| 3 | `ecma262` | 201 | https://tc39.es/ecma262/#sec-copyright-and-software-license | Ecma copyright notice (NOT confirmed open) | Quotation with attribution and a pinned section; no wholesale reproduction | Does the copyright/software-licence section permit quoting a numbered section with attribution? (The hardest of the four — and it gates the most pages.) |
| 4 | `rfc` | 2 | https://trustee.ietf.org/documents/trust-legal-provisions/ | IETF-Trust-BCP78 | Attribution; BCP 78 distinguishes quotation from reproduction | Does BCP 78 permit quoting an RFC section with attribution, short of reproducing it whole? |

Clearing `bcd` + `ecma262` makes the 118 pipeline-generated JS pages publishable as facts-only
(`wefik publishable` confirms the count); `cpython` unblocks the Python facts.

## Not cited yet — review when their domains get content (0 pages today)

`whatwg` (CC-BY-4.0 claimed), `w3c` (W3C Document Licence — confirm which version), `posix` (read-only
online, confirm no redistribution), `postgresql-docs` (confirm the project licence covers the docs, not
only the software), `mdn` (⚠ CC-BY-SA, share-alike — prefer authoring from the primary spec; see the
registry note), `tldr-pages` (CC0 claimed), `endoflife-date` (site vs data licence may differ).

## Never a source — do not review as one

`w3schools`, `stackoverflow`, `devdocs` are Mode D (reference-only; CI rejects them as sources). The
RFC-0004 software (`pyodide`, `sqlite-wasm`, `codemirror`, `jetbrains-mono`) are shipped artifacts, not
sources of text — their notices are a packaging concern, handled when RFC-0004 is decided.

## Recording a decision

For each source you confirm, in `sources/registry.yaml` set `licence_verified: true`, `verified_by: <your
handle>`, `verified_on: <date>`, and fill `attribution_required` / `attribution_text` / `share_alike` from
what you read. Re-verify annually — an upstream licence can change.
