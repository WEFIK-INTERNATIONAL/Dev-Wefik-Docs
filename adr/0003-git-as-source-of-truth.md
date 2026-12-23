# ADR-0003: Git as the source of truth

- **Status:** accepted
- **Date:** 2026-12-23
- **Deciders:** wefik-planning

## Context

The corpus needs provenance, history, attribution, review and the ability to be forked or mirrored
by anyone. It must also be possible to rebuild every derived artefact from scratch.

## Decision

> **Git is the single authoritative store.** Content is files on disk. Every database — search
> index, compat tables, chunk corpus, embeddings — is derived and rebuildable.

## Consequences

### Positive
- Review, history, blame and provenance come free, and they are the things we most need
- Contributors already know the tools; review-by-pull-request *is* the quality mechanism
- The corpus is forkable and mirrorable, which is the distribution strategy and the insurance policy
- No operational database on the read path, so disaster recovery for any derived store is "run the
  build again"

### Negative
- No concurrent editing; no WYSIWYG for non-technical contributors
- Large binary assets would be a problem — hence SVG-only diagrams
- Repository size grows with history, which at 100k pages needs attention

### Neutral
- Makes GitHub a dependency for authoring, though not for serving

## Alternatives considered

| Alternative | Why not |
|---|---|
| **A CMS** | Routes around review, which is the quality mechanism. Adds authoritative state outside Git |
| **Database-backed content** | Loses free provenance and history; puts a database on the critical path; makes mirroring hard |
| **Hybrid (Git + CMS editor)** | Possible later as an editor *over* Git. Not as a second source of truth |

## Reversal

Very expensive and not meaningfully reversible. This decision shapes governance, contribution,
backup policy and the openness guarantee. Treat it as foundational.

## Trigger for revisiting

Contribution volume from non-technical domain experts becoming the binding constraint — which
would argue for an editor *on top of* Git, never a second authoritative store.
