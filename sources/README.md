# Sources

[`registry.yaml`](registry.yaml) is the licence gate. CI rejects any `sources[].id` in page
frontmatter that does not resolve here, and any page that is not a draft and cites an entry that is
not `licence_verified: true`.

## Current status: seed template, nothing verified

Every entry ships with `licence_verified: false`. The `licence_claimed` fields were written from
public knowledge at planning time and are a **starting point for human review**, not a
verification. While an entry is unverified, no page may cite it.

This is deliberate. A plausible-looking licence field is exactly the kind of unverified claim
this project exists to refuse, and the standard applies to our own metadata before it applies to
anyone else's.

## What a reviewer does

For each entry:

1. Open the source's own licence page — the one linked in `licence_url`, not a third-party summary
2. Confirm the licence **actually governs the material we intend to use**. A repository's
   `LICENSE` file frequently does not cover the prose in `docs/`
3. Record the SPDX identifier in `licence_claimed`, corrected if it was wrong
4. Set `attribution_required`, `attribution_text` and `share_alike` from the real terms
5. Confirm `mode` and `permitted_use` are consistent with those terms
6. Set `licence_verified: true`, `verified_by: <your handle>`, `verified_on: <date>`

An agent may draft an entry. **Only a person may set `licence_verified: true`** — verification
requires someone who can be asked why they signed off.

## Highest-risk entries

| Entry | Why it needs care |
|---|---|
| `mdn` | Share-alike prose. A sample adapted from it **cannot** be CC0. The likeliest accidental violation in the project |
| `rfc` | BCP 78 distinguishes quotation from reproduction, and the provisions are revised |
| `posix` | Free to read is not free to redistribute |
| `w3c` | More than one document licence has been used over time |
| `endoflife-date` | Site content and underlying data may differ |
| `postgresql-docs` | Confirm the project licence covers the docs, not only the software |

## Mode D entries

`w3schools`, `stackoverflow` and `devdocs` are listed **so the guard can reject them**. Listing a
source we refuse to use makes the refusal a gate rather than something a contributor has to
remember under deadline.

## Blocking prerequisite

Legal review of this registry and of
[`../docs/03-ingestion/01-license-compliance.md`](../docs/03-ingestion/01-license-compliance.md)
is a **Phase 1 blocking prerequisite**, recorded in
[`../docs/08-roadmap/06-risk-register.md`](../docs/08-roadmap/06-risk-register.md) as R3.
