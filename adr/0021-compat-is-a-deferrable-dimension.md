# ADR-0021: Compatibility is a deferrable dimension of the machine tier

- **Status:** proposed.
- **Date:** 2026-12-29
- **Deciders:** an AI agent implemented the rule the owner set out (publish a verified signature and a
  working example without waiting on compat) and recorded it here for the owner to accept or reject.

## Context

ADR-0016 (machine-verified facts, proposed) made a page "machine-ready" only when *every* compatibility
row re-derived from a machine source — in practice, only `bcd`. That rule put 386 pages out of reach even
when their signature re-derived from source and their example executed, because their compat cited a
non-BCD source:

- `ecma262` and WHATWG specs state a version a person reads; there is no machine endpoint to re-derive it.
- `cpython` version notes are hand-inferred (e.g. "predates the Python 3 annotation convention"); there is
  no `versionadded` to read.
- `rustdoc` stability versions are machine-readable, but only from a rustdoc-JSON artifact that is not
  built in-gate here (see ADR-0016 and the prober).

For those targets no importer can exist yet, so the pages would wait forever — while a reader would have
been better served by the verified signature and the executed example the page already carries. ADR-0015
already lets a draft defer its example rather than invent one; compatibility deserves the same honesty.

## Decision

A reference page is **machine-ready** when all three hold, and compatibility is not among them:

1. its entity **exists** in the runtime — probed, or NOT CHECKED where no prober reads its language (the
   latter is not readiness, but it is never counted as absence);
2. the signature it shows **matches** the one extracted from source;
3. it carries at least one **executed** (`verify="run"`) example — "a verified signature *and* a working
   example". A page with no runnable example is not machine-ready (and could not publish: a published page
   must carry an example, BK010).

**Compatibility is a separate, deferrable dimension.** A compat row is *machine-verified* when its source
re-derives mechanically — `bcd`, and `go-stdlib` (the `since` version is read from `GOROOT/api/go1*.txt`).
Any other source is *deferred*: the row stays, rendered with its unverified marker (ADR-0015), and does
**not** block machine-readiness or publication. Per target:

| target source | status | why |
|---|---|---|
| `bcd` | machine-verified | the BCD importer re-derives every browser/runtime row |
| `go-stdlib` | machine-verified | `since` read from `GOROOT/api/go1*.txt` on every run |
| `ecma262`, WHATWG | deferred | a spec version is read by a person; no machine endpoint |
| `cpython` | deferred | version notes are hand-inferred; no `versionadded` to read |
| `rustdoc` | deferred | machine-readable, but no rustdoc-JSON artifact is built in-gate yet |

The licence gate is unchanged: a page that *reproduces* an unverified Mode B/C source (e.g. `bcd`) is still
held by `wefik publish` until a person clears it (ADR-0017). A page whose sources are all Mode A citations
(e.g. `cpython`, `ecma262`, `go-stdlib`) is licence-clear and may publish now.

## Consequences

### Positive

- A verified signature and a working example publish now, instead of waiting for a compat source that may
  never be machine-readable.
- Compat importers can be added per target later (rustdoc first) without re-gating anything: a target
  simply moves from deferred to machine-verified.
- The published number can move off zero through licence-clear (Mode A) families without an owner tick.

### Negative

- A published page may show a compat row that is not machine-verified. It is rendered as deferred/unverified,
  not as a confirmed fact, so it is honest — but it is less than full coverage.

### Neutral

- `bcd`-citing pages are unaffected: they are still held by the licence gate until the owner clears `bcd`.

## Alternatives considered

- **Keep the all-BCD requirement (status quo).** Rejected: it blocks 386 pages indefinitely, several of
  whose targets can never have a machine source.
- **Drop non-machine compat rows on publish.** Rejected: it discards real, cited data; deferring is more
  honest than deleting.
- **Invent the missing versions.** Forbidden (CLAUDE.md §6).

## Reversal

Restore the `pageVerdict` requirement that every compat row be `MACHINE_SOURCES`-sourced, and drop the
executed-example requirement back to "no un-executed example".

## Trigger for revisiting

A machine importer exists for every compat target a page can cite (rustdoc-JSON wired in-gate first), at
which point "deferred" should shrink toward empty and the owner may choose to require coverage again.
