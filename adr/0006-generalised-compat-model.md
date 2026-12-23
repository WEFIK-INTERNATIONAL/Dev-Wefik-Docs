# ADR-0006: Generalised compatibility model

- **Status:** accepted
- **Date:** 2026-12-23
- **Deciders:** wefik-planning

## Context

`browser-compat-data` and caniuse proved that compatibility-as-data is extremely valuable — both
are consumed by tooling across the industry. Neither has been generalised beyond browsers. A
developer cannot currently ask, as structured data, "which Python versions support this syntax" or
"which Postgres versions have this operator".

## Decision

> Compatibility is expressed as a **support matrix over arbitrary versioned targets** — languages,
> runtimes, engines, browsers, databases, operating systems, packages and specs — declared in
> `taxonomy/targets.yaml` with an **explicit version scheme per target**, and served as data at
> `/api/v1/compat/*`.

## Consequences

### Positive
- Differentiator D2: a capability no other reference offers
- Enables the target lens — "show me only what is true for Node 18" — across every domain
- Enables version-filtered search, which falls out of the same data for free
- Browser data comes free from BCD (CC0)

### Negative
- **For non-browser targets there is no existing dataset. We author it.** This is a significant
  part of the project's value and a significant part of its cost, and the asymmetry should be
  understood up front
- Version comparison needs per-target ordering rules — `3.10 > 3.9` is false under string
  comparison and true under every scheme we use
- Every reference page now has a compat obligation, which raises the per-page cost

### Neutral
- Requires a nightly job tracking upstream version feeds

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Compat as prose** | Unqueryable, unfilterable, and silently rots. This is what everyone else does and it is why the data does not exist |
| **Browsers only** | Duplicates BCD and abandons the actual opening |
| **Per-version pages** | Multiplies maintenance by version count and fragments retrieval so a reader's query matches the wrong version |

## Reversal

Hard. Compat is embedded in the schema, the API, search filtering and the target lens. Removing it
would remove the main differentiator.

## Trigger for revisiting

If authoring compat data proves to dominate per-page cost without proportional reader value —
measured by target-lens usage and compat API consumption. In that case, narrow the *required
target set* per domain rather than abandoning the model.
