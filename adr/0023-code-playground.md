# ADR-0023: The code playground — a separate browser-only surface at /play

- **Status:** proposed.
- **Date:** 2026-12-31
- **Deciders:** an AI agent implemented the owner's directive (build a browser-only code playground, mobile-first,
  CodeMirror 6, shipped in phases) and recorded the architecture decisions here for the owner to accept or reject.
- **RFC:** rfcs/0004-code-execution.md (the full platform, still open; this is its browser-only "smaller version").

## Context

`briefs/01-code-execution-platform.md` and RFC-0004 scope a code-execution platform. The plan's non-goals
(`docs/00-vision/05-non-goals.md`) park a "live code execution sandbox" but unpark "interactive examples" when
"a sandboxing approach exists with bounded cost and no reader tracking". A **browser-only** playground meets that
condition as an architectural property, not a promise: nothing executes on a server, so server cost is zero and
there is no reader data to track. The server-backed languages (Java, C#, PHP) keep the cost and security burden of
RFC-0004 §3 and stay deferred until the owner has a budget.

ADR-0004 commits reference/concept/guide pages to **0 KB of JavaScript**, enforced by a CI budget gate. An editor is
hundreds of KB. The two must not merge.

Verified before adopting (from the repositories themselves): CodeMirror 6 is MIT and actively maintained (6.6.0
2026-03-12, 6.7.0 2026-06-23; the `codemirror/dev` meta-repo is archived for issue tracking only — the `@codemirror/*`
packages ship current from npm). Monaco is also MIT, so the editor choice is not a licence call.

## Decision

> We build the playground as a separate surface at **`/play`**, its own Astro entry and its own JS bundle. A reference
> page may **link** to `/play` (0 KB); it must never import it. Astro route-splitting keeps `/play`'s bundle off every
> docs page, so the ADR-0004 0 KB gate is untouched; `/play` is explicitly exempt from the docs payload budget and
> carries its own.
>
> The editor is **CodeMirror 6** (MIT), used vanilla (no framework): it is modular, light and built for touch, and the
> audience is new developers on phones — the deciding factor over Monaco's desktop-assumed weight.
>
> Every phase in scope is **browser-only**: no server, no accounts, no database. User code runs in a **Web Worker**
> (never the main thread) that a Stop button can always terminate; HTML/CSS runs in a **sandboxed iframe**. Language
> runtimes (Pyodide, sql.js, …) load **lazily**, only when their language is chosen, and are cached by the service
> worker.
>
> **Performance budget for `/play`:** the shell's initial JavaScript is **≤ 220 KB gzipped** (CodeMirror 6 + the app;
> JavaScript and HTML/CSS need no runtime download). Each language runtime loads on demand and is never counted against
> the shell. A `/play`-specific budget check enforces the shell number; it is separate from the docs' 0 KB gate.

## Consequences

### Positive
- Unlimited free usage, instant startup, and offline operation in the PWA — because the reader's own machine runs it.
- The feature no competitor can copy: every CI-verified `verify="run"` example gets an "Open in playground" link, the
  same sample through the same path the corpus already executes (brief §2).
- A sandbox escape or editor XSS cannot reach the docs' cookies, storage or service-worker scope — the bundle is
  isolated by route today, and can move to `play.wefik.in` (a separate origin) if the owner adds the DNS entry.

### Negative
- A real, hundreds-of-KB JavaScript bundle now exists in a project whose identity is 0 KB docs. It is a maintenance and
  dependency surface (the editor, each runtime) that the docs do not have. It is firewalled to `/play`, never the docs.
- Mobile-first means every change is tested at 360 px, by hand and in e2e — a standing cost.
- Browser-only cannot run Java/C#/PHP; those wait for a server (RFC-0004 §3) and a budget. Setting that expectation is
  part of the deal, not a gap to paper over.

### Neutral
- `/play` is a route in this repo, not a separate project; a later move to `play.wefik.in` is a deployment change, not
  a rewrite.

## Alternatives considered

| Alternative | Why not |
|---|---|
| Monaco instead of CodeMirror 6 | Both MIT, so not a licence call; Monaco is the VS Code editor — heavier and desktop-assumed, with historically weak touch support. The audience is on phones. |
| Embed a REPL iframe on every reference page | Breaks the ADR-0004 0 KB JS gate on the docs; a link costs 0 KB and keeps the surfaces separate. |
| Add React for the editor | CodeMirror 6 is framework-agnostic; adding React is weight this project does not otherwise carry. Vanilla is lighter and enough. |
| Build the server runner now | That is RFC-0004 §3 — cost, egress control, one-shot sandboxes, a spend ceiling. It needs an owner budget and a seven-day RFC, and it is not what the browser-only value (most of the value) requires. |

## Reversal

Cheap and total. `/play` is one route, one bundle, imported by nothing. Deleting its pages and its budget entry removes
it without touching a single docs page or gate. No data migration — there is no data.

## Trigger for revisiting

Revisit when a requested language cannot run in the browser (Java, C#, PHP) and the owner commits a budget — that
reopens RFC-0004 §3 (the server tier) — or when the `/play` shell first exceeds its 220 KB budget, which should force a
lazy-loading or editor-feature decision rather than a budget raise.
