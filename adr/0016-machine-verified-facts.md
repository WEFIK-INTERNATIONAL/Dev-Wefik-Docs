# ADR-0016: A machine verification tier for imported and executed facts

- **Status:** proposed — needs an owner decision. An AI agent drafted this and may propose, not accept.
- **Date:** 2026-12-28
- **Deciders:** the owner. This ADR is opened, not merged, by the agent that wrote it.

## Context

FM013 requires every `confidence: verified` fact to carry a human verifier who is not the author. That
rule was written when every fact was hand-authored and a person reading the source was the only check
there was. It is no longer the only check. Signatures now come from the TypeScript `lib.*.d.ts` and
CPython's `inspect`; compat rows from a pinned MDN browser-compat-data import; example outputs from code
executed in CI (`verify="run"`); existence and arity from the running engine (`wefik probe`). For this
bounded class of facts a one-time human attestation is *weaker* than what the pipeline already does: a
human checks once and never again, whereas the import and the execution re-run on every build and turn
the build red the moment a fact drifts. The door is welded shut by a rule that has not caught up.

## Decision (proposed)

Add a `machine` verification tier. A fact qualifies when its value is **(i)** imported from a
licence-cleared dataset at a pinned version, or **(ii)** produced by executing code that re-runs in CI —
and the check keeps running on every build. `machine` covers **signatures, compat rows, executed example
outputs, and existence/arity, and nothing else.** It explicitly does **not** cover prose, descriptions,
performance or security guidance, recommendations, history, or any claim about what a reader *should* do;
those stay `confidence: unverified` until a person verifies them, because they are interpretation, not
extraction. A page whose facts are all `machine` and whose prose is absent or still pending may publish as
a **facts-only** page, with the prose gap marked. Licence clearance — a human setting `licence_verified` —
stays a human gate and a precondition; `machine` never bypasses it.

## Consequences

- The gate stops conflating "a human must read the source" with "a fact must be checkable." The first
  stays, for prose; the second is satisfied, more strongly, by a re-running check.
- The effect is visible before it is enacted: `wefik publishable` already computes, as a dry run, how many
  pages would qualify. Accepting this ADR means adding `machine` to the confidence model and letting those
  pages publish — a separate, reviewed schema change, not done here.
- The risk is scope creep. The tier is deliberately narrow: a fact that is interpretation, not extraction,
  never qualifies. When in doubt it stays `unverified`.
