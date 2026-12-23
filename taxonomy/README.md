# Taxonomy

The canonical vocabularies. **Public interface** — these appear in URLs, the API and every
consumer's index. See [`../docs/02-content/01-taxonomy.md`](../docs/02-content/01-taxonomy.md).

| File | Governs | Change process |
|---|---|---|
| [`topics.yaml`](topics.yaml) | The topic tree, per domain | Domain owner; **ADR for renames** |
| [`targets.yaml`](targets.yaml) | Compatibility targets and version schemes | Taxonomy PR |
| [`tags.yaml`](tags.yaml) | Controlled tag vocabulary | Taxonomy PR; **ADR for a new family** |
| [`difficulty.yaml`](difficulty.yaml) | Difficulty levels | ADR |
| [`symbols.yaml`](symbols.yaml) | Symbol search dictionary | Taxonomy PR |
| [`prominence.yaml`](prominence.yaml) | Search ranking overrides | Taxonomy PR |
| [`universes/`](universes/) | Entity universe declarations | Domain owner |

## Validation

`wefik taxonomy check` verifies:

- Every `topic` in frontmatter exists here (`FM006`)
- Every `tag` exists here (`FM005`)
- Every compat `target` exists here (`FM007`)
- Every version string is valid under its target's declared scheme (`FM008`)
- Every `related[].target` resolves (`FM009`)
- No topic tree exceeds 5 levels (`T1`)
- No topic has more than one parent (`T2`)
- No version appears as a topic level (`T6`)

## The rule most likely to be violated

**T6 — version is never a taxonomy level.** `languages/python/stdlib/...`, never
`languages/python/3.12/stdlib/...`. Version lives in `compat`.

It is the easiest rule to break under pressure and the most expensive to undo, because reversing
it means rewriting every URL in the corpus. The validator checks for it explicitly.
