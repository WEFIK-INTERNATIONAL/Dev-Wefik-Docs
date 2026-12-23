# Ingestion pipeline specification

The technical specification for Mode B (licensed adaptation) and Mode C (data import). Mode A
(primary authoring) needs no pipeline — it is a human reading a specification.

## Stages

```
 fetch → snapshot → parse → map → normalise → enrich → emit → review
```

Every stage is idempotent and independently re-runnable. Intermediate artefacts are retained so
a mapping change can be re-applied without re-fetching, which matters because re-fetching is the
slow, rate-limited and rude part.

### fetch

```bash
wefik ingest fetch --source=tldr --ref=v2.3.0
```

- Fetches from the pinned ref recorded in the registry
- Respects `robots.txt` and rate limits; identifies itself with a generic client string and a
  contact URL — never a person's name or email
- Fails closed if the registry says `mode: D`, or if `licence_verified` is `false`
- Output: `tooling/ingestion/.cache/{source}/{ref}/raw/`

### snapshot

- Records content hash, fetch timestamp, and an archive URL where available
- Output: `snapshot.json` — the evidence that the source said what we claim it said, on the date
  we claim we read it

This stage exists because "the upstream changed and now our citation looks wrong" is a routine
occurrence, and without a snapshot it is indistinguishable from "we made it up".

### parse

Source-specific parsers in `tooling/ingestion/parsers/{source}.ts`. Produces a neutral
intermediate representation — not our schema yet.

Parsers are intentionally dumb: extract structure, do not interpret. Interpretation belongs in
`map`, where it is reviewable.

### map

A declarative mapping from the source's model to ours, in
`tooling/ingestion/mappings/{source}.yaml`:

```yaml
source: tldr
version: 1
page_type: recipe
domain: infrastructure
topic_from: "platform + command"
field_map:
  title: "$.name"
  summary: "$.description"
  examples: "$.examples[*]"
defaults:
  difficulty: working
  lifecycle: current
  confidence: inferred        # never 'verified' from automated mapping
attribution:
  from_registry: tldr
unmapped_policy: fail          # fail | warn | drop
```

**`confidence: inferred` is mandatory for all automated mapping.** Nothing reaches `verified`
without a human. `unmapped_policy: fail` is the default: a source field we did not anticipate is
a signal, not noise, and silently dropping it is how systematic errors hide.

### normalise

- Rewrites to house style where mechanically safe (terminology, casing, code fencing)
- **Does not rewrite prose semantics.** Machine rewriting of meaning is not permitted
- Normalises code fences, adds language tags, applies formatters
- Maps versions onto declared targets in `taxonomy/targets.yaml`

### enrich

- Resolves entity references against existing pages
- Infers `related[]` from cross-references in the source
- Attaches compat data where available
- Injects attribution from the registry

### emit

- Writes MDX to a staging directory, never to `content/`
- Validates against the schema; invalid output fails the batch
- Generates a batch manifest: items, sources, mapping version, licence summary

### review

- Batch branch, PR, reviewed in slices
- **First slice reviewed completely before the rest is generated** — see the bulk generation guard
  in [`../01-architecture/02-content-pipeline.md`](../01-architecture/02-content-pipeline.md)
- Reviewer raises `confidence` to `verified` per page, or leaves it `inferred`

## Mode C — data import

Structured data (BCD, endoflife.date) takes a shorter path:

```
fetch → snapshot → validate → map → merge → diff-review
```

- Validated against our compat schema before merge
- **`diff-review` is mandatory**: a human reviews the *change*, not the dataset. A 40,000-row
  import cannot be reviewed; a 112-row diff can
- Conflicts with existing hand-authored data are flagged, never auto-resolved — hand-authored
  data was verified by a person and automated data was not

## Scheduling

| Source | Frequency |
|---|---|
| BCD | Weekly |
| endoflife.date | Daily |
| tldr-pages | Monthly |
| Target version feeds | Daily |
| Mode B prose sources | On demand only |

Automated imports open a PR. **They never merge themselves**, including the daily ones. An
auto-merging data pipeline is an unreviewed write path into a corpus whose entire value is that
everything in it was reviewed.

## Observability

Every run records: source, ref, item counts, unmapped fields, validation failures, duration.
Published to the ingestion dashboard. A rising unmapped-field count means the upstream changed
shape and the mapping needs attention — usually before anything visibly breaks.

## Failure policy

| Failure | Response |
|---|---|
| Fetch fails | Retry with backoff; fail the run after 3 attempts |
| Licence check fails | **Abort immediately**, no partial output |
| Unmapped fields | Per `unmapped_policy`, default fail |
| Schema validation fails | Abort the batch; emit a report |
| Diff exceeds a size threshold | Hold for explicit human approval |

The last rule catches the upstream-restructuring case: when a dataset's shape changes, the diff
is enormous and mechanical review is worthless. Better to stop and look.

---

*Next: [Normalisation](04-normalization.md).*
