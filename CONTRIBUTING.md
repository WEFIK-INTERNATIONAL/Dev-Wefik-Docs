# Contributing

Thank you for considering it. This project's binding constraint is **reviewer capacity**, so the
most useful thing you can do is make your contribution easy to review.

## Read first

- [Style guide](docs/02-content/04-style-guide.md) — the voice, and the banned words
- [Quality bar](docs/06-governance/02-quality-bar.md) — what "good enough to publish" means
- [Code sample standards](docs/02-content/05-code-sample-standards.md) — if you are writing code

Ten minutes here saves a review cycle.

## The one rule that matters most

> **Never state a technical fact you have not checked against a primary source.**

If you cannot confirm something — a default value, an error type, a version number — write
`confidence: unverified` and say what is missing. **That is genuinely useful work.** A plausible
guess is not: it creates a liability that looks exactly like an asset, and no later audit finds it.

## Where to start

Pick a rung from the contribution ladder. From Phase 1 on, a coverage page will also list the gaps,
ordered by search demand.

| Rung | Contribution | Time | Why it is useful |
|---|---|---|---|
| 1 | Report an error | minutes | You are our main error-detection mechanism |
| 2 | Fix a typo or broken link | minutes | |
| 3 | **Add or correct a compat row** | 15 min | Fills a cell no other reference has. Reviewable in two minutes |
| 4 | **Add an example to an existing page** | 30 min | CI executes it, so verification is nearly free |
| 5 | Verify an existing page | 30 min | The scarcest work in the project |
| 6 | Write a recipe or cheatsheet entry | 1 hour | |
| 7 | Write a reference page | 2 hours | |
| 8 | Declare a universe, own a topic | ongoing | |

**Rungs 3 and 4 are the sweet spot.** A single verified compat row with a pinned source is a real
contribution you can make in a coffee break, in a domain you already know.

## Workflow

```bash
git checkout -b your-branch
pnpm install
pnpm wefik new reference languages/python/stdlib/collections/counter   # scaffolds a valid page
# gather your primary sources BEFORE writing
pnpm wefik validate content/reference/.../counter.mdx
pnpm wefik grade --explain reference/languages/python/stdlib/collections/counter
git commit && push && open a PR
```

Content-only changes need no local build — the preview deployment renders your page on the PR.

## Before requesting review

1. Does the first sentence answer the question the title asks?
2. Is every normative claim sourced, **with a `pinned_ref`**? A URL alone is not provenance
3. Do the examples run? Did you run them?
4. Would each section make sense quoted on its own, without the rest of the page?
5. Is the version scope stated?
6. Any banned words? (`simply`, `just`, `easy`, `powerful`, `seamless`, …)
7. Would you rely on this page in production?

`wefik grade --explain` answers most of these mechanically.

## Verifying a page

Verification is the scarcest work here (rung 5), and the most direct. Every machine-extracted page ships as
`confidence: unverified`: it is live and searchable on the site, but carries a `noindex` tag and stays out of
the sitemap, so a search engine never sees it until a person has checked it ([ADR-0022](adr/0022-unverified-publish-tier.md)).

Read the page against the primary source it cites, confirm every fact, then — if you are not its sole author
— record your sign-off:

```bash
pnpm wefik verify reference/languages/go/stdlib/bytes/clone --by your-handle
```

That flips `confidence` to `verified`, writes you into `verified_by` and today into `last_verified`, and makes
the page indexable on the next build. Commit the one-line frontmatter change in a PR. Verify only facts you
actually checked: a signed-off page is one a reader — and now a search engine — is told to trust.

## What you can expect

| | |
|---|---|
| First response | within 7 days |
| Review against | the written quality bar, not a reviewer's taste |
| Credit | `contributors[]` on the page and in the API, with your role |
| Rejection | always with a written reason |
| Surprises | none — the bar is published and does not move mid-review |

## What you may not do

- **Set `confidence: verified` on your own page.** A verifier who is not the sole author does that
- **Copy from a proprietary source.** W3Schools and similar are `mode: D` in
  [`sources/registry.yaml`](sources/registry.yaml) and CI rejects any page citing them. Close
  paraphrase with cosmetic changes is a derivative work, not original expression
- **Cite a source that is not in the registry**, or one whose `licence_verified` is still `false`
- **Publish security content without a security reviewer.** No exceptions, including for maintainers

## Licensing and the DCO

By contributing you agree that:

- Prose is licensed **CC BY-SA 4.0**
- Code samples are **CC0 1.0** (unless adapted from a share-alike source, which must be declared)
- Tooling is **Apache-2.0**
- The content is your own work, or properly licensed and attributed

Sign off your commits:

```bash
git commit -s -m "your message"
```

That certifies the [Developer Certificate of Origin](https://developercertificate.org/).

## AI-assisted contributions

Permitted and expected. They change nothing about verification or review — there is no fast lane.

If you used AI assistance, declare it:

```yaml
authoring:
  ai_assisted: true
  model: "<model-id>"
  drafted: "2026-12-23"
```

Disclosure is not a judgement. It exists so that if a systematic error is later traced to a drafting
approach, the blast radius is queryable instead of archaeological.

**An AI agent may hold no role above contributor.** It may draft and open PRs; it may not verify,
approve or merge. Verification requires someone who can be asked why they signed off. See
[`docs/06-governance/03-roles.md`](docs/06-governance/03-roles.md).

## Reporting an error

Every page has a correction link that opens a pre-filled issue. No account needed to report —
friction here costs us errors we would otherwise have found.

| Severity | Response |
|---|---|
| Security-relevant or data-loss | unpublished within 1 hour, fixed within 24 |
| Wrong normative claim | fixed within 72 hours |
| Misleading, missing caveat | 2 weeks |
| Typo, clarity | normal queue |

## Code of conduct

[`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md), enforced. Technical standards here are strict; that is
not a licence for how people are treated. A project whose constraint is reviewer capacity cannot
afford to drive reviewers away.
