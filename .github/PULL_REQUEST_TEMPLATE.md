## What this changes

<!-- One or two sentences. -->

## Type

- [ ] Content — new page
- [ ] Content — correction or expansion
- [ ] Compat data
- [ ] Example added or fixed
- [ ] Verification of an existing page
- [ ] Tooling / site code
- [ ] Schema or taxonomy change (**requires an ADR**)
- [ ] Documentation of the project itself

## Sourcing

<!-- Required for any page containing a normative claim. -->

- [ ] Every normative claim has a `sources[]` entry
- [ ] Every source has a **`pinned_ref`** — a spec section, RFC number, commit SHA or release tag.
      A URL alone is not provenance
- [ ] Every source resolves in `sources/registry.yaml`
- [ ] No `mode: D` source is cited (W3Schools, Stack Overflow, DevDocs)
- [ ] Attribution is present where the licence requires it

## Self-check

- [ ] `pnpm wefik validate` passes
- [ ] `pnpm wefik grade --explain` reviewed, and I know which criteria this page does not meet
- [ ] The first sentence answers the question the title asks
- [ ] Each section makes sense quoted on its own, without the rest of the page
- [ ] Examples run — **I ran them**
- [ ] Version scope is stated
- [ ] No banned words (`simply`, `just`, `easy`, `powerful`, `seamless`, …)

## Verification state

<!-- Authors do NOT set confidence: verified on their own work. -->

- [ ] `confidence` reflects reality, and I have **not** marked my own work `verified`
- [ ] Anything I could not confirm is marked `unverified` with a note saying what is missing

## Licensing

- [ ] This is my own work, or properly licensed and attributed
- [ ] No content copied or closely paraphrased from a proprietary source
- [ ] Any sample adapted from a share-alike source declares `sample_licence`
- [ ] Commits are signed off (`git commit -s`) — DCO

## AI assistance

- [ ] Not AI-assisted
- [ ] AI-assisted, and `authoring.ai_assisted` is declared in frontmatter

<!-- Disclosure is not a judgement. It means that if a systematic error is
     later traced to a drafting approach, the blast radius is queryable. -->

## Security

- [ ] Not security-relevant
- [ ] Security-relevant — **a security reviewer is required.** No exceptions

## Notes for the reviewer

<!-- What you are unsure about. Where you want a second opinion. What took
     the longest. Flagging your own uncertainty is useful, not weakness. -->
