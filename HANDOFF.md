# Handoff — read this before you continue

> **Temporary file.** Delete it once you have acted on it. `START-HERE.md` is the permanent
> briefing; this is only the diff between what you were handed and what is on `main` now.

You started work before three pull requests merged. **`main` has moved. Sync before you write
anything**, or you will conflict with changes that were made for reasons you cannot see from your
working copy.

```bash
git fetch origin && git checkout main && git pull
```

If you have uncommitted work, commit it on a branch first, then merge `main` into that branch.
Do not force-push over anything.

---

## 1. What changed while you were working

Three merges: PR #1 (the plan), PR #2 (a licence-gate fix), PR #3 (acting on an adversarial
review). PR #3 is the one that affects you, because it changed the contract you are building
against.

### Gates you must now pass

There are **five**, all enforced in CI, all runnable locally. Run them before every push:

```bash
pip install pyyaml jsonschema
python3 -I tooling/prototype/validate.py         # schema + FM rules + Mode D + licence gate
python3 -I tooling/prototype/check_fixtures.py   # asserts the validator REJECTS bad pages
python3 -I tooling/prototype/registry_check.py   # source registry structure
python3 -I tooling/prototype/style_check.py      # banned words, in prose only
python3 -I tooling/prototype/linkcheck.py        # internal link integrity
```

These are Python prototypes. **Port them to TypeScript as part of the `wefik` CLI; do not extend
them in Python.** Their logic is the specification — read them before you write the TypeScript,
because several rules are subtler than the prose describing them.

### Contract changes that will break assumptions you may have made

| Change | What it means for you |
|---|---|
| **Compat sources are now licence-gated** | `compat.targets[].source` goes through the same registry resolution, Mode D guard and licence gate as `sources[]`. It previously went through nothing |
| **`chunk.schema.json` enforces its guarantees** | `scope` is required (G4); `tokens` has a floor of 200 (G5) with an `is_tail` exception for a page's last chunk; `provenance.sources` needs `minItems: 1` (G3) |
| **`entityId` accepts operators** | `=>`, `?.`, `::`, `<=>` now have legal IDs. The old pattern excluded them while Phase 0's gate demanded they resolve |
| **Banned-words gate rewritten** | It had a bypass (`grep -v 'banned'`) and matched inside code fences and in `just-in-time`. Now: prose only, with an auditable `<!-- allow:word -->` per-word opt-out |
| **`ecma262` licence claim corrected** | It claimed CC-BY-SA-4.0; its own licence URL points at Ecma International's copyright notice. It now says no open licence is confirmed |

### Platform reality, verified against Cloudflare's docs on 2026-12-23

**A single Cloudflare Pages project cannot hold this corpus.** 20,000 files on Free, 100,000 on
paid, against at least three files per page:

- Free is exhausted at **~6,600 pages**
- Paid is exhausted at **~33,000 pages**
- Phase 3 targets **50,000**

**Domain-sharded deployment is structural, not a contingency.** One Worker per domain, each under
100,000 files, 500 Workers available on a paid account. Plan the build for sharding from the
start — it is also the fix for build time and build memory, so you get three problems solved by
one mechanism. Details and sources: `docs/01-architecture/06-infrastructure.md`.

Two more: the Pages build timeout is a hard **20 minutes** (the old "< 20 min" target had zero
margin, now 12 min per shard), and **500 builds/month on Free** is below this plan's own
assumption of 20 commits a day.

---

## 2. Decisions that are not yours to make alone

Three things are blocked on a human, and no amount of good engineering routes around them. If you
hit them, stop and ask — do not pick the convenient answer.

### 2.1 Phase 0 cannot be exited without two humans

The roles in `docs/06-governance/03-roles.md` formed a closed cycle: verifier needs a domain owner,
who needs a maintainer, who needs maintainer consensus. With nobody holding any role there was no
entry point, and Phase 0's exit gate requires six pages *"verified by a human who is not the
author."*

A `## Bootstrapping` section now resolves it: founding maintainers named in an ADR may grant
verifier directly on recorded evidence. But:

- **The non-author rule has no founding exception.** One person authors a page or verifies it,
  never both.
- **So Phase 0 needs at least two people.** Not two full-time — two willing to read a spec and
  sign off on six pages.
- **You are not one of them.** `03-roles.md`: an AI agent holds no role above contributor and may
  not set `confidence: verified`. You may draft and open PRs. You may not verify your own work or
  anyone else's.

**Until a founding ADR names people, publish nothing.** `status: draft` is always available and is
where unverified work belongs. Six seed pages and fourteen registry sources are deliberately
unverified right now; leave them that way until a human changes it.

### 2.2 RFC-0001 and RFC-0002 — decide before writing content tooling

Both are breaking schema changes that cost six fixtures today and every page in the corpus later.
Read them in full; they are short.

- **`rfcs/0001-stable-identifiers.md`** — `chunk_id` derives from **block position** and `page.id`
  from a **quarterly-revised** `topic`, yet both ship as stable public interfaces. Inserting one
  block renumbers every chunk after it, and G5's own split/merge rule triggers that without any
  authored edit. A topic rename simultaneously forces and forbids an `id` change.
- **`rfcs/0002-block-level-schema.md`** — there is no block-level schema, so two of the five
  Tier 1 **hard gates** ("normative blocks with no sources", "confidence verified on all normative
  blocks") are uncomputable as written.

**Do not build the chunker or the validator's FM011 until these are decided.** You would implement
a contract that is about to change.

### 2.3 The cost model's headline may understate the commitment

`docs/07-operations/02-cost-model.md` calls "150 person-years" the single most important number.
That is the **one-time build cost**. The same document separately states a standing re-verification
load of 15–25 FTE at 50,000 pages — which at 150,000 pages is another **45–75 FTE every year, in
perpetuity** — and never multiplies it out or carries it into the strategy section.

This is a question about ambition, not a bug. Raise it with the owner; do not quietly edit the
number.

---

## 3. What to build, in order

Phase 0 is `docs/08-roadmap/01-phase-0-foundation.md`. Its exit gate is the authority; this is the
sequencing.

1. **The `wefik` CLI**, ported from `tooling/prototype/`. Start with `validate` — it must run in
   **under 5 seconds for a single file**, because authoring feedback slower than that stops being
   used, and an unused validator enforces nothing.
2. **The Astro site**, per ADR-0001 and ADR-0004. Reference pages ship **no framework runtime**.
   Note the gate conflict flagged below.
3. **The six page-type layouts**, rendering the six seed pages in `content/`.
4. **Pagefind (Tier 1 search)**, including symbol tokenisation for `=>`, `::`, `?.`.
5. **`wefik grade --explain`.** Do not skip this. "Not reference grade" is discouraging; "missing
   compat for `deno` and `bun`; example 2 needs `verify=run`" is a task. It is the
   contributor-experience feature that matters most.
6. **The offline bundle and PWA.**

### A gate conflict to resolve, not work around

Phase 0's exit gate contains both:

- *"Reference pages ship **0 KB of JavaScript**"*
- *"Offline: the PWA serves the seed pages and search works with the network disabled"*

A PWA needs a service-worker registration script. One of those checkboxes must fail. The honest fix
is to change the gate to **"≤ 2 KB: service-worker registration and the search-dialog opener only,
no framework runtime"** and have `wefik budget` assert the module list rather than a zero. **Open an
ADR for it — do not silently ship JS onto reference pages**, and do not silently drop the PWA.

### Things that will tempt you and are wrong

- **Do not disable a gate to make a build pass.** Fix the content or fix the code. A gate that goes
  red and gets skipped is absent exactly when it matters.
- **Do not publish a page you cannot verify.** Mark it `unverified` with a note on what is missing.
  That is useful work. A plausible guess is a liability that looks exactly like an asset.
- **Do not cite W3Schools, Stack Overflow or DevDocs.** They are `mode: D` and CI rejects them.
  Close paraphrase leaves no registry entry, so that one is on you, not the gate.
- **Do not optimise for page count.** `wefik grade` and the coverage denominator are the metrics;
  pages published is not one.
- **Do not add `products/`-style material.** `products/PORTFOLIO.md` and `products/REEL-ANALYSIS.md`
  are already outside the scope `CLAUDE.md` declares. Either move them or add an explicit carve-out —
  but do not use them as precedent.

---

## 4. The logo and visual identity

A separate, self-contained task. Read all of it before starting; the first point is the one that
matters most.

### 4.1 First: this contradicts the brand document

`docs/04-design/05-brand.md` currently says:

> - **Wordmark**, not a symbol logo. Set in the sans face, medium weight, tight tracking
> - **No illustration style, no mascot, no gradient, no pattern library.** None of it survives
>   chunking, printing or a 3G connection, and none of it helps a reader find a parameter

The owner has asked for a logo. **That is their call and it is a reasonable one** — but
`CLAUDE.md` is explicit that a contradiction between plan and reality gets recorded, not
tolerated. So:

**Open `adr/0009-visual-identity.md` first, recording the amendment, then build to it.** Do not
edit `05-brand.md` without the ADR, and do not build the logo without amending `05-brand.md`.

There is also a real engineering argument for the amendment, which the ADR should state: a pure
wordmark **cannot** fill a 16×16 favicon, a 180×180 touch icon or a 512×512 maskable PWA icon. The
PWA is a Phase 0 deliverable. Those slots need a glyph whether the brand document likes it or not.

### 4.2 The resolution to build

**A wordmark-led identity with a minimal glyph, the glyph used only where a wordmark cannot go.**

| Asset | Use | Notes |
|---|---|---|
| Wordmark | Site header, docs, README | "WEFIK **Dev Docs**" — weight contrast, not colour contrast |
| Glyph | Favicon, touch icon, maskable PWA icon, OG image | Must read at **16px** |
| Lockup | OG image, README hero | Glyph + wordmark + `dev.wefik.in` |

### 4.3 Hard constraints — these come from the project, not from taste

- **SVG, hand-authored.** Readable path data, no editor cruft, no embedded raster.
- **Monochrome-first.** It must work in pure black, pure white, and one colour. If it only works
  in colour it is not finished.
- **No gradient, no shadow, no bevel, no mascot, no 3D.** The brand document's prohibition on these
  stands and the ADR should not weaken it.
- **Brand colour is `#0b63ce` (light) / `#5fa8ff` (dark)** — from `docs/04-design/01-design-tokens.md`.
  Use it as an accent at most. Never as the only thing distinguishing two parts of the mark: the
  design principles forbid colour as the sole carrier of meaning, and that applies to the logo too.
- **Dark-mode variant is co-equal, not an afterthought.** Same file, `currentColor` or a
  `prefers-color-scheme` block.
- **Contrast:** the mark must clear **4.5:1** against both `--color-bg` values. Check it, record
  the numbers in the ADR.
- **Total weight under 4 KB** for the wordmark SVG. The performance budget is a CI gate and the
  logo ships on every page.
- **It must survive**: 16px, greyscale print, a 3G connection, and being embedded in a chunk's OG
  card by someone else's crawler.

### 4.4 "Copyright free" — what that actually means here

The owner's phrasing needs unpacking, because three different things are tangled in it:

1. **Original, not copied.** Do not trace, adapt or "take inspiration from" any existing mark —
   not MDN's, not DevDocs', not any framework's. Before committing, state in the ADR what you
   checked it against.
2. **You cannot clear a trademark and neither can I.** A logo is trademark territory, not just
   copyright, and clearance is jurisdictional. `docs/03-ingestion/01-license-compliance.md` already
   sets the honest precedent: *engineering guidance written by engineers, not legal advice.* Write
   the same sentence in the ADR. Flag that a professional search is needed before the mark is used
   commercially or registered. **Do not write "cleared", "copyright free" or "trademark safe"
   anywhere.** That is a verification claim, and R2 forbids making one you have not verified.
3. **Font licensing.** If you set the wordmark in Inter and convert to outlines, check the SIL Open
   Font License terms yourself and record what you find — the reserved-font-name provision and what
   it does and does not cover for artwork is exactly the kind of detail this project does not
   guess at. **Mark it `unverified` in the ADR if you cannot confirm it.** A drawn wordmark, with
   letterforms you constructed, avoids the question entirely and is the safer path.

### 4.5 WEFIK attribution — do it properly, not in the logo

The owner wants WEFIK credited as the organisation behind this. **Putting "by WEFIK" inside the
logo is the weakest possible way to do that** — it makes the mark busier, fails at 16px, and is the
first thing cropped by every social card. Credit belongs in the places machines and readers
actually read:

| Where | What |
|---|---|
| Site footer | "A WEFIK project — `wefik.in`", on every page |
| `LICENSE-CONTENT` | Already attributes to WEFIK; keep it |
| Attribution string | `WEFIK Dev Docs — https://dev.wefik.in — CC BY-SA 4.0` |
| JSON-LD on every page | `publisher: { "@type": "Organization", "name": "WEFIK" }` |
| `llms.txt` | Name WEFIK as publisher, so AI systems citing the corpus credit it |
| Every chunk's `attribution` | Already in `chunk.schema.json`; it travels into every mirror |
| Bulk export manifest | `attribution.json` |
| OG image | Small "WEFIK" lockup — this is the one image slot where it belongs |
| `ATTRIBUTION.txt` in offline bundles | Required by licence anyway |

That is credit that survives being scraped, chunked, mirrored and quoted by a model — which is
precisely the ambition. A logo credit survives none of it.

### 4.6 Deliverables

```
assets/brand/
├── wordmark.svg              currentColor, < 4 KB
├── wordmark-lockup.svg       glyph + wordmark + domain
├── glyph.svg                 the 16px-legible mark
├── favicon.svg
├── favicon-32.png
├── apple-touch-icon-180.png
├── maskable-512.png          PWA, with the required safe-area padding
├── og-default.png            1200×630, with the WEFIK lockup
└── README.md                 usage rules, clear space, minimum sizes,
                              what must never be done to the mark
```

Plus `adr/0009-visual-identity.md`, and the amendment to `docs/04-design/05-brand.md` that the ADR
authorises.

### 4.7 How to judge whether it is good

Not "does it look nice." Three tests, all of which it must pass:

1. **The 16px test.** Render the glyph at 16×16 in a browser tab. If you cannot tell what it is,
   start again.
2. **The monochrome test.** All colour removed. Still legible, still distinct.
3. **The restraint test.** `05-brand.md`: *"A reference earns trust by looking precise and staying
   out of the way."* If the mark is the most interesting thing on a reference page, it is wrong.
   The content is the product; the logo is a bookmark.

A reader looking up `Array.prototype.reduce()` at 2am should notice the answer, not the branding.

---

## 5. New: the code execution platform

A second large request has arrived: an online compiler for `dev.wefik.in`, covering as many
languages as possible, aimed at new learners, and good enough that AI assistants recommend it.

**The brief is [`briefs/01-code-execution-platform.md`](briefs/01-code-execution-platform.md).
Read it before you start, and read section 1 before you design anything.**

The short version:

- Live code execution is a **stated non-goal**, but "interactive examples" is **deferred with a
  published unlock condition**: *"a sandboxing approach exists with bounded cost and no reader
  tracking."* That condition is the specification. Start with `rfcs/0003-code-execution.md`.
- **Build it on a separate origin.** ADR-0004 commits reference pages to 0 KB of JavaScript and no
  origin server. An execution service is the opposite architecture. Merging them breaks a CI gate.
- **WASM in the browser first, server-side only where unavoidable.** Browser execution satisfies
  the unlock condition almost by construction: zero marginal cost, nothing leaves the device,
  works offline in the PWA.
- **The differentiator is the corpus, not the compiler.** Every sample here is already CI-executed
  with `verify=run`, and `taxonomy/targets.yaml` already declares version schemes — so
  version-matrix execution ("run this across Python 3.9 to 3.13 and diff") is available to this
  project and to no competitor. Build that early.
- **Ship the MCP server in the first release.** An assistant that can call `run_snippet` as a tool
  will use it; one that has to send the user to a website will not. That single decision does more
  for the "AI recommends it" goal than any UI work.
- Security section is a release blocker, not a backlog. Read it twice.

## 6. If you are unsure

In this order, per `CLAUDE.md`:

1. Check the primary specification.
2. Mark it `unverified` and move on.
3. Open an issue.

**Do not prefer guessing confidently.** The whole value of this project is that a reader can trust
it, and a reader cannot tell the difference between a fact you verified and one you invented.
