# Normalisation

Turning foreign structure into ours. The rule: **adopt the facts, never the shape.**

## Why mapping, not adoption

Every documentation source organises itself around its own concerns. A vendor's reference is
organised around their product's architecture; a spec is organised around normative requirements;
a community cheatsheet is organised around tasks.

Adopting those structures as they come produces exactly what DevDocs produces: breadth with no
coherence, where a reader must relearn the layout per source. Our single-model property — D3 — is
the thing that makes the corpus more than the sum of its sources, and it only exists if every
import is mapped.

## Mapping rules

**N1 — Every source field maps to a schema field, or is explicitly dropped with a reason.**
Silent drops hide systematic loss. `unmapped_policy: fail` is the default for this reason.

**N2 — Structure is derived from our taxonomy, not the source's.** A source's section hierarchy
informs the mapping; it does not become our topic tree.

**N3 — Automated mapping produces `confidence: inferred`, never `verified`.** A machine confirming
a machine is not verification.

**N4 — Prose is adapted by a human or carried verbatim under its licence.** Machine rewriting of
meaning is not permitted — it produces text that reads as ours and whose accuracy nobody checked.

**N5 — Entity names preserve upstream spelling exactly.** `Array.prototype.reduce`, `epoll_wait`,
`Cache-Control`. Never normalised to a house casing convention.

**N6 — Code is reformatted but not rewritten.** Formatting to ecosystem convention is safe;
changing logic, idiom or API usage is authoring and requires review as authoring.

## Common transformations

| Source shape | Our shape | Notes |
|---|---|---|
| Prose paragraph describing parameters | `params` block | The high-value transformation; makes parameters queryable |
| "Supported in X 3.4+" in prose | `compat.targets[]` entry | Prose → data. Requires the target to be declared |
| Mixed guide/reference page | Split into two pages | Per the page-type rules |
| Deeply nested section tree | Flattened to ≤ `h3`, split if needed | Deep nesting indicates a page that should be several |
| Untagged code fence | Tagged with language + `verify` mode | Language inferred then **confirmed** by parsing |
| "Note:" callouts | `caveat` / `security` / `performance` blocks | Typed, so they render and chunk correctly |
| Inline version conditionals | `compat` + inline version note | Data first, prose second |
| Tables of support | `compat` block | Never kept as a rendered table |

The first row is where most of the value is created. A parameter description trapped in a
sentence cannot be filtered, compared across languages, rendered in a cheatsheet, or answered
from by a retrieval system. The same fact as a `params` row can do all four.

## Quality floor for imports

Imported content must meet the same floor as authored content, or it does not publish:

- Frontmatter complete and valid
- Sources recorded with `pinned_ref`
- Attribution present where required
- Examples tagged with a verify mode
- Length within the page type's range
- No banned words (checked mechanically against the style guide list)

Imports failing the floor are held in staging with a report, not published at lower quality.
There is no "good enough because it was free" tier — a page's cost of acquisition is invisible to
the reader and irrelevant to whether they can trust it.

## Handling conflicts

When imported data contradicts existing content:

1. **Never auto-resolve.** Flag it.
2. Hand-authored verified content wins by default — a person checked it.
3. The conflict is documented as a caveat if both are defensible.
4. If the import is right and we are wrong, that is a **correction** and goes through the
   correction path, including a note of what changed.

Conflicts are valuable signal. A disagreement between a spec and an implementation, or between
two vendor docs, is often exactly the thing a developer hits in production and cannot find
documented anywhere.

## Mapping versioning

Mappings are versioned (`version: 1` in the mapping file). Changing a mapping requires:

- A version bump
- A note of what changed
- Re-running against the pilot set
- A diff review against previously-imported content

Previously-imported content is **not** silently re-mapped. Re-mapping is an explicit, reviewed
batch, because a mapping change that improves 400 pages and quietly corrupts 20 is a net loss
nobody notices.

---

*Next: [Attribution](05-attribution.md).*
