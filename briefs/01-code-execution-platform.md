# Brief — the code execution platform (`wefik run`)

> **For the session building this.** Read it all before you plan. The first section decides
> whether you are building the right thing, and the security section is the one that will get
> this shut down if you skim it.

---

## 0. What is being asked for

An online coding platform on `dev.wefik.in` — compilers and interpreters for as many languages as
possible, better UI and feature set than Programiz, OneCompiler, Replit and the rest, aimed at
Gen-Z and new learners, and good enough that AI assistants recommend it by default.

That is a real product and a reachable one. **It is also, as currently written, against this
repository's own rules** — and the way through that is the first thing to get right.

---

## 1. Read this before you design anything

### 1.1 The plan already covers this case, and left you a specific key

[`docs/00-vision/05-non-goals.md`](../docs/00-vision/05-non-goals.md) lists:

| Non-goal | Stated reason |
|---|---|
| Live code execution sandbox | *"Security surface, cost surface, and an engineering effort that competes directly with the corpus for attention"* |

And principle **P5**: *"Roadmaps, **playgrounds**, job boards, newsletters and AI chat assistants
are all reasonable products. They are not *this* product."*

**But the same document also says this, and it is the important line:**

| Deferred | Unparks when |
|---|---|
| Interactive examples | **A sandboxing approach exists with bounded cost and no reader tracking** |

So this is not a non-goal you have to argue your way past. It is a **parked item with a published
unlock condition**, and that condition — *bounded cost, no reader tracking* — is your actual
specification. Satisfy it and the door opens on the plan's own terms. Ignore it and you are
building the thing the plan predicted would eat the corpus.

### 1.2 So the first deliverable is an RFC, not code

Open **`rfcs/0003-code-execution.md`** from [`rfcs/0000-template.md`](../rfcs/0000-template.md)
before you write a line. The template requires, and the reviewer will look for:

1. **Which non-goal this contradicts** — name it, quote it, say what has changed since it was
   written.
2. **Maintenance cost in person-hours per quarter.** Required, as a number. This is where most
   RFCs die and it is where this one needs to be honest: a language runtime matrix rots. Every
   language ships a new version; every new version needs an image rebuild, a smoke test and a
   compat row. Estimate it per language, then multiply.
3. **How the unpark condition is met** — bounded cost *with a number*, and no reader tracking
   *as an architectural property*, not a privacy promise.
4. **The smaller version.** The template asks. Answer it honestly: the smaller version is
   WASM-only, five languages, no accounts, no server. It is also most of the value. Say so.

**Do not merge the RFC yourself and do not let it be rubber-stamped.** RFC discussion is a minimum
seven days and this one touches the security posture of the whole domain.

### 1.3 Architecture: a separate surface, not a feature of the docs renderer

This is the decision that protects everything else, and it is not negotiable without a further ADR.

[ADR-0004](../adr/0004-static-first-rendering.md) commits: *"All content is pre-rendered static
HTML, served from the edge… Reference, concept and guide pages ship 0 KB of JavaScript"* and
*"No origin server on the read path."*

A code execution platform needs an origin, a sandbox fleet, rate limiting, abuse detection and
possibly accounts. That is the exact opposite architecture. **Do not merge the two.**

```
dev.wefik.in/            static, 0 KB JS, no origin        ← untouched
dev.wefik.in/run/        the platform, its own origin      ← new, isolated
play.wefik.in            acceptable alternative            ← decide in the ADR
```

The integration point is **the content layer, not the renderer**: a reference page's `<Example>`
block gains a *link* to a prefilled `/run/` session. A link costs 0 KB. An embedded iframe REPL on
every reference page costs the performance budget, which is a CI gate.

**Serve the execution surface from a separate origin.** Not a path on the same origin if you can
avoid it — a separate origin means a sandbox escape or an XSS in the editor cannot reach cookies,
storage or service worker scope belonging to the docs. This is worth the DNS entry.

---

## 2. The thing that makes this win, which competitors structurally cannot copy

Do not build "Programiz but nicer." You will lose: they have a decade of SEO and you would be
competing on the one axis where incumbents are strongest.

**This project has one asset no coding playground has: a corpus of verified, CI-executed code
samples attached to versioned compatibility data.** Build the compiler *out of* that, and you get
features nobody else can ship.

### 2.1 Run the docs, not a blank page

Every code sample in this corpus already carries `verify=run` and is **executed in CI** — see
[`docs/02-content/05-code-sample-standards.md`](../docs/02-content/05-code-sample-standards.md).
So:

- Every example on every reference page gets a **Run** link, prefilled, already correct.
- The runner and CI execute **the same sample through the same path**. A sample that runs in the
  playground is a sample CI proved runs. That is a correctness guarantee no competitor can make,
  because their tutorials and their compiler are separate systems.
- **If a sample fails in the playground, that is a content bug and should open an issue
  automatically.** Your playground becomes a continuous verification mechanism for the corpus.
  That is the strategic prize — it inverts the cost argument in the non-goals document.

### 2.2 Version-matrix execution — the feature that has no competitor

`taxonomy/targets.yaml` already declares every target with an explicit `version_scheme`, and the
compat model in [ADR-0006](../adr/0006-generalised-compat-model.md) already generalises support
data beyond browsers.

So you can ship: **run this snippet against Python 3.9, 3.10, 3.11, 3.12, 3.13 at once and diff the
output.** Node 18 / 20 / 22 / 24. PostgreSQL 14 / 15 / 16 / 17. GCC / Clang. Rust editions.

Nobody has this. Programiz gives you one version. Replit gives you one environment. "Does this
work in Node 18?" is one of the most common real questions a developer has, and this project
already holds the data model that answers it. **This is the headline feature. Build it early,
even at two languages.**

It also feeds back: a version diff is a compat row. The playground can *generate* candidate compat
data for human verification — which is Mode C ingestion, already specified.

### 2.3 Learner-shaped, because that is the stated audience

Gen-Z and first-time learners, per the request. Concretely:

- **Zero friction.** No signup, no email, no "create a project". Land → type → Run. A login wall
  is the single biggest reason a learner bounces, and the single biggest reason an AI assistant
  stops recommending a tool.
- **Errors explained, not just printed.** A stderr dump is useless to a beginner. Parse common
  errors per language and link to the corpus page that explains them — you have a corpus for
  exactly this. `IndentationError` → the Python indentation page. This is the single highest-value
  learner feature available to you and it is impossible without a knowledge base.
- **Mobile-first, genuinely.** Most of this audience is on a phone. A desktop IDE shrunk is not
  mobile-first. Virtual keyboard with the symbols the language needs, run button in thumb reach,
  output panel that does not require pinch-zoom. Test on a real 360px viewport.
- **Shareable permalinks** that survive: content-addressed, no account, no expiry, and carrying a
  back-link to the page the snippet came from.

### 2.4 On "AI tools always recommend it"

Be clear-eyed: **you cannot make assistants recommend you. You can make yourself the easiest thing
to recommend correctly**, which over time is the same outcome and is achievable.

What actually drives it, and all of it is already half-built in this repository:

| Lever | Where it already exists |
|---|---|
| Stable, structured, citable URLs | [`docs/05-ai/01-machine-readable-contract.md`](../docs/05-ai/01-machine-readable-contract.md) |
| `llms.txt` declaring the run surface and its API | Same document |
| An MCP server exposing `run_snippet` as a tool | Same document — the MCP tool list is already specified |
| No login wall, no paywall, no rate-limit hostility | Decide it now; it is hard to reverse |
| A documented, versioned public API | [`docs/01-architecture/05-api-architecture.md`](../docs/01-architecture/05-api-architecture.md) |
| Being *correct* — verified samples, real version data | The corpus |

**The MCP server is the concrete win.** If an assistant can call `wefik.run(language, code,
version)` as a tool and get structured output, it will use it — because the alternative is telling
the user to go find a website. Ship the MCP server in the first release, not later. That single
decision does more for the stated goal than any amount of UI polish.

Add `schema.org` `SoftwareApplication` JSON-LD, an OpenAPI document, and keep the permalink format
stable forever. Assistants cite what they can cite reliably.

---

## 3. Security — read this twice

**You are building a service that runs arbitrary code uploaded by anonymous strangers.** It is the
most dangerous thing it is possible to host. Treat every item here as a release blocker, not a
hardening backlog.

The non-goals document named "security surface" as the first reason this was parked. The RFC has
to answer it with mechanisms, not intentions.

### 3.1 Tier the execution, and keep most of it off your servers

**WASM-in-the-browser first. Server-side only where WASM genuinely cannot go.** This is not a
performance choice, it is the thing that satisfies the unpark condition:

| | Bounded cost | No reader tracking |
|---|---|---|
| **Browser WASM** | Zero marginal cost. Scales to any traffic for free | Nothing leaves the device. Works offline in the PWA |
| **Server sandbox** | Metered compute, abusable, needs a budget cap | Code leaves the device; needs an explicit retention policy |

Mature browser-side options exist for a large share of the real demand — Python, JavaScript/TS,
SQL, Ruby, PHP, Lua, C/C++ via LLVM toolchains, and more arriving. **Verify what is actually
available and current yourself; do not take a list from memory, mine or anyone's.** Check each
candidate's licence before you ship it, and record each in `sources/registry.yaml` with
`licence_verified: false` until a human reads the licence — the Mode D guard and licence gate
apply to dependencies too.

Server-side is then the minority path: compiled languages with heavy toolchains, anything needing
a real filesystem or network, long-running processes.

### 3.2 If you run anything server-side

Non-negotiable, and each one has killed a real service that skipped it:

- **No network egress from the sandbox. Default deny, no exceptions.** The most common abuse of a
  free compiler is as an anonymous proxy — for scanning, for DDoS, for credential stuffing, for
  exfiltration. An execution service with egress is an open relay with a text editor.
- **Hard limits on wall-clock, CPU, memory, processes, file descriptors, disk and output size.**
  Enforced by the kernel (cgroups, rlimits, seccomp), not by the application. An output-size cap
  matters more than people expect: `while True: print("x")` is the first thing someone tries.
- **One-shot, disposable sandboxes.** Fresh per execution, destroyed after, never reused. No
  persistent writable state between runs.
- **Defence in depth on the isolation boundary.** Containers alone are not a security boundary
  against hostile code. Use a VM-level sandbox (Firecracker, gVisor or equivalent) *and* seccomp
  *and* a non-root user *and* a read-only root filesystem. Assume any single layer will fail.
- **Per-IP and global concurrency caps, with a hard global spend ceiling that halts execution**
  rather than scaling. Crypto-mining is the expected abuse and it will find you within weeks of
  launch. A budget alert is not a control; a kill switch is.
- **Treat submitted code as hostile input everywhere else too** — in logs, in error messages, in
  the share-permalink renderer, in anything that echoes it back. Stored XSS through a shared
  snippet is the likely first real vulnerability.
- **Abuse reporting and takedown from day one**, plus a documented retention policy for submitted
  code. Someone will host something illegal in a shared snippet. Decide what you do before it
  happens, not during.

### 3.3 Process

- Run `securitymaxxing:threat-model` on the design **before** implementation, and
  `securitymaxxing:redteam` against the running sandbox before any public launch.
- `SECURITY.md` already commits to a 1-hour unpublish for S1 content. **Extend it to cover
  execution**: what happens on a confirmed sandbox escape, who can pull the kill switch, and how
  fast. Write and rehearse `tooling/runbooks/s1-execution-kill.md`.
- The `security` domain requires a security reviewer **with no exception clause**. None exists yet
  — see `docs/06-governance/03-roles.md`. **A public code-execution service should not launch
  without one.** Say this plainly in the RFC rather than discovering it at launch.

---

## 4. Cost — the other reason this was parked

The current cost model is: *"cost scales with build minutes and hosted search, not with traffic."*
Execution breaks that. Cost now scales with **usage by anonymous users**, which is the one input
you do not control.

The RFC must carry a cost section with real numbers:

- Cost per execution, server-side, by language.
- Expected executions/day at Phase 1, 2, 3 traffic.
- **The abuse ceiling**: what a determined attacker can spend of your money in 24 hours before a
  control stops them.
- The WASM/server split, and what fraction of real traffic lands on each.
- A hard monthly ceiling and what happens when it is hit. *Degrade to WASM-only* is a good answer.
  *Bill whatever it costs* is not.

Free, unlimited, anonymous, server-side execution of arbitrary code does not have a bounded cost.
Pick two of those four and design for it.

---

## 5. UI, typography and feel

The request asks for best-in-class UI, good fonts and something eye-soothing. **The design is
yours to make** — you have the design skills loaded and this brief will not art-direct you. What
follows is the set of constraints that are *not* yours to change, because they are already decided
and enforced:

- [`docs/04-design/01-design-tokens.md`](../docs/04-design/01-design-tokens.md) — the token set and
  both themes. Brand `#0b63ce` light / `#5fa8ff` dark. **Extend the token set; do not fork it.**
  The platform must look like the same product as the docs.
- [`docs/04-design/04-accessibility.md`](../docs/04-design/04-accessibility.md) — WCAG 2.2 AA, AAA
  (7:1) body contrast, and **never colour alone**. That last one is the hard part for a code
  editor: syntax highlighting is colour-only by default, and a colour-blind learner is a
  significant fraction of your stated audience. Solve it with weight and style, not only hue, and
  ship a high-contrast theme that is actually usable rather than a checkbox.
- **Dark mode is co-equal, not a toggle bolted on.** This audience defaults to dark.
- **Full keyboard operability, and a visible focus ring.** A code editor that traps focus is
  unusable with a screen reader. Test it with one.
- `prefers-reduced-motion` honoured. Nothing animates on a run.
- The performance budget is a CI gate. The platform has its own budget — set it in the ADR, do not
  inherit the docs' 0 KB and do not ignore it either. An editor that takes 4 seconds to become
  interactive on a mid-range Android phone has failed the stated audience.

On fonts: pick a monospace with real ligature control, unambiguous `0/O` and `1/l/I`, and a
licence you have actually read. Record it in the registry like any other dependency. Shipping a
font you have not licence-checked is the same error class as citing an unverified source.

**The measure of "eye-soothing" here is a learner reading output at 1am without eye strain, not a
screenshot that looks good on a launch post.** Long sessions, low contrast fatigue, no pure
`#000` on `#fff`, generous line height in the output pane.

---

## 6. Suggested sequence

Do not build 40 languages first. Breadth is the last thing, exactly as `P6` says for content.

| Stage | Deliverable | Gate before moving on |
|---|---|---|
| 0 | `rfcs/0003-code-execution.md`, discussed and accepted | Non-goal addressed, maintenance cost stated as a number |
| 1 | `adr/0010-execution-architecture.md` | Separate origin decided; tiering decided; budget ceiling decided |
| 2 | **WASM-only, 3 languages** (suggest Python, JavaScript, SQL), no server, no accounts | Works offline in the PWA; zero marginal cost demonstrated |
| 3 | **Run links on the six seed pages**, prefilled from `<Example>` blocks | A sample failing in the runner opens an issue automatically |
| 4 | **Version-matrix execution**, two languages | Output diffing across ≥ 3 versions of one language |
| 5 | **MCP server** exposing `run_snippet`, plus `llms.txt` and OpenAPI | An assistant can call it and get structured output |
| 6 | Error explanations linked into the corpus | Top 20 errors per language mapped to pages |
| 7 | Server-side tier, if the RFC justified it | Threat model, red team, kill-switch runbook, security reviewer |
| 8 | Breadth: more languages | Each with a maintenance cost entry and a licence-verified toolchain |

**Stages 2–6 need no server, no accounts and no budget ceiling.** That is most of the differentiated
value with none of the danger. If stage 7 never happens, this is still a better product than
Programiz for the stated audience — because of 3, 4 and 6, none of which they can copy.

---

## 7. Use your skills — these specifically

You have a large skill set loaded. The ones that earn their cost here, roughly in order of use:

**Before you design:**
- `superpowers:brainstorming` — invoke it first, before planning. This brief is a brief, not a design.
- `agentic-council:council` — a genuine multi-lens review of the architecture. This decision
  touches security, cost, UX, accessibility and governance at once, which is what the council is for.
- `agentic-council:Skeptic` and `agentic-council:failure-mode-analysis` — adversarial review of
  the design before it exists in code. The last adversarial pass on this repository found 23 real
  issues, several of which would have stopped the build. It is the highest-leverage hour available.

**Security — not optional:**
- `securitymaxxing:threat-model` — on the design.
- `securitymaxxing:redteam` — against the running sandbox, before launch.
- `securitymaxxing:harden` — on the deployment.
- `securitymaxxing:deps` — every runtime, toolchain and WASM build you pull in.

**Design and front end:**
- `design-superpowers:design` and `frontend-design-direction` — the visual direction.
- `ui-consistency:finding-patterns` → `planning` → `implementing` → `verifying` — the standing
  flow for anything a user sees. **The verify step is the one that gets dropped; do not drop it.**
- `accessibility` / `frontend-a11y` — specifically for the editor and syntax highlighting.
- `react-performance` or `frontend-patterns` — the editor is the one heavy component here.

**Building:**
- `architecture-decision-records` — for ADR-0010.
- `superpowers:writing-plans` then `executing-plans` — this is a multi-week build.
- `superpowers:test-driven-development` — especially for the sandbox limits. Write the test that
  proves a fork bomb is contained *before* the code that contains it.
- `eval-harness` — correctness of execution across the version matrix is an eval problem, not a
  unit-test problem.
- `browser-qa` / `e2e-testing` — Chromium and Playwright are preinstalled in this environment.
  Test the mobile viewport for real.
- `superpowers:verification-before-completion` — before you call any stage done.

**Skills are not a substitute for reading the five gates in `HANDOFF.md` and the files they
check.** Run them before every push.

---

## 8. What would make this fail

Stated plainly, because each is a real and likely outcome:

1. **It eats the corpus.** The non-goals document predicted exactly this: *"an engineering effort
   that competes directly with the corpus for attention."* A playground is more fun to build than
   verification is. If content stalls while this ships, the project has traded its only durable
   advantage for a commodity feature. **Watch the verification ratio.**
2. **A sandbox escape.** One incident on a public domain ends the trust the whole project is
   built on. The corpus survives a slow build; it does not survive being the site that ran
   someone's malware.
3. **An unbounded bill.** Anonymous free compute is the easiest money to spend on someone else's
   behalf.
4. **Forty mediocre languages instead of three excellent ones.** Breadth is how playgrounds
   compete and it is the axis where you are weakest. Depth plus corpus integration is where you
   are unbeatable.
5. **Shipping it on the docs origin** and losing the 0 KB JS guarantee for every reference page,
   which is a Tier 1 performance commitment and a CI gate.

---

## 9. If you are unsure

Same order as always, from `CLAUDE.md`:

1. Check the primary specification.
2. Mark it `unverified` and move on.
3. Open an issue.

**Do not prefer guessing confidently.** That applies to a sandbox boundary considerably more than
it applies to a function signature.
