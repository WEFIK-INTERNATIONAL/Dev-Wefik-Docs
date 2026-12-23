# Content model

> **This is the most important document in the repository.** Everything else is implementation
> detail. If the content model is right, every surface becomes cheap to build and the corpus
> compounds in value. If it is wrong, no amount of engineering recovers it, because the only fix
> is re-cutting every page by hand.

## The central idea

A page is not a document. A page is a **rendered view of structured claims about entities**.

Concretely:

```
Entity: languages/javascript/builtins/Array#prototype.reduce
  │
  ├── signature     reduce(callbackFn, initialValue?) → T
  ├── params        callbackFn: (acc, cur, idx, arr) => T   [required]
  │                 initialValue: T                          [optional]
  ├── returns       T — the accumulated value
  ├── errors        TypeError if callbackFn is not callable
  │                 TypeError on empty array with no initialValue
  ├── compat        js: ES5+ · node: 0.10+ · deno: 1.0+ · bun: 0.1+
  ├── claims        [each with sources, verification date, confidence]
  └── examples      [each runnable, each tested in CI]
```

The reference page renders all of it. The cheatsheet renders the signature. A recipe renders one
example. A chunk carries one claim plus enough identity to stand alone. **Same data, six
renderers.**

The mistake to avoid — and it is the mistake almost every documentation project makes — is
writing prose first and extracting structure later. Extraction after the fact never completes,
because prose smears the structure across sentences in ways no parser recovers. Structure comes
first; prose explains the structure.

## The five obligations of every claim

Every normative statement in the corpus carries five things. These are the contract.

| Obligation | Field | Why |
|---|---|---|
| **Provenance** | `sources[]` | Where it came from, pinned |
| **Currency** | `last_verified` | When it was last checked |
| **Scope** | `compat` / `verified_against` | What it is true *for* |
| **Confidence** | `confidence` | How sure we are |
| **Attribution** | `verified_by`, `contributors[]` | Who stands behind it |

A statement missing any of these is not publishable. Not "discouraged" — **not publishable**, as
a CI gate.

### What counts as normative

A claim is normative if a reader could act on it and be wrong:

- Signatures, parameter types, defaults, return values
- Error conditions and exception types
- Version support, availability, deprecation
- Security guidance and secure defaults
- Performance characteristics and complexity
- Behavioural guarantees ("this is atomic", "order is preserved")

Not normative: introductory framing, analogies, editorial recommendations clearly marked as such,
and navigational prose. These still must not be *wrong*, but they do not require a pinned source.

## Blocks

Content is composed of typed blocks. Each block may carry its own provenance and confidence,
because a page is rarely uniformly verified — it is common to be certain about a signature and
uncertain about an edge case, and page-level confidence hides exactly that.

| Block | Purpose | Appears in |
|---|---|---|
| `prose` | Explanation | all |
| `signature` | Formal signature | reference |
| `params` | Parameter table | reference |
| `returns` | Return value | reference |
| `errors` | Error conditions | reference |
| `compat` | Support matrix | reference, concept |
| `example` | Runnable code + explanation | all |
| `caveat` | Gotcha, surprising behaviour | all |
| `security` | Security consideration | all |
| `performance` | Performance characteristic | reference, concept |
| `migration` | How to move off/onto this | legacy, deprecated |
| `steps` | Ordered procedure | guide, tutorial |
| `diagram` | Build-time SVG | concept |
| `comparison` | Side-by-side table | concept, guide |
| `syntax-card` | Dense syntax cluster | cheatsheet |

Closed vocabulary. Adding a block type requires an ADR, because every block type must be
renderable in **all five projections** — HTML, Markdown, JSON, chunk and bundle. A block type
that only renders in HTML is a page-layout feature masquerading as content structure.

## Chunking contract

Chunks are derived, never authored. The contract:

1. **One claim cluster per chunk.** A chunk answers one question.
2. **Self-sufficient.** Every chunk carries a header with entity ID, entity name, page title,
   domain, and scope. A retrieval system quoting a chunk out of context must still be correct.
3. **Stable ID.** `{page-id}#chunk-{n}`, with `n` derived from block position.
4. **Content-hashed per block, not per page.** Editing block 3 changes chunk 3's hash and nothing
   else — so a typo fix does not force a full corpus re-embed.
5. **Provenance attached.** Sources, `last_verified`, `verified_against`, `confidence`.
6. **Size bounded.** 200–1,200 tokens. Blocks larger than the ceiling split at semantic
   boundaries; blocks below the floor merge with their sibling.

Obligation 2 is the one that is hard and the one that pays. Most documentation chunks badly
because paragraph three says "it" and means something named in paragraph one. Writing for chunk
self-sufficiency means naming the subject again. It reads as slightly repetitive to a human
reading top-to-bottom, and it is *correct* for every other reader. We accept the trade
deliberately — see the style guide.

## Entity-first authoring

The authoring order is:

1. **Enumerate entities** for a topic from the primary source (spec index, stdlib listing, header
   file, CLI `--help`, protocol registry)
2. **Record the entity list** in the coverage map with the known universe size
3. **Document entities** to reference grade, in prominence order
4. **Then** write concept pages that explain how the entities relate
5. **Then** write guides and recipes that use them
6. **Then** generate cheatsheets, largely from entity data

Steps 1–2 before writing anything is what makes coverage *measurable* rather than
self-congratulatory. "We have 400 Python pages" means nothing. "We cover 400 of the 612 public
entities in the Python standard library's collections, itertools and functools modules" means
something, and it tells a contributor exactly where to help.

## Relationship to the schema

| Concept here | Schema artefact |
|---|---|
| Page | [`schemas/page.schema.json`](../../schemas/page.schema.json) |
| Frontmatter | [`03-frontmatter-spec.md`](03-frontmatter-spec.md) |
| Entity | [`schemas/entity.schema.json`](../../schemas/entity.schema.json) |
| Compat | [`schemas/compat.schema.json`](../../schemas/compat.schema.json) |
| Chunk | [`schemas/chunk.schema.json`](../../schemas/chunk.schema.json) |
| Taxonomy | [`taxonomy/topics.yaml`](../../taxonomy/topics.yaml) |
| Targets | [`taxonomy/targets.yaml`](../../taxonomy/targets.yaml) |

The schemas are the enforcement; this document is the explanation. Where they disagree, the
schema wins for behaviour and this document is the bug.

## Anti-patterns

| Anti-pattern | Why it is fatal |
|---|---|
| Prose that buries the signature | The signature is the answer; it goes first, as data |
| One page per version | Multiplies maintenance by version count, fragments retrieval |
| Compat written as a sentence | Unqueryable, unfilterable, and silently rots |
| "See the section above" | Breaks on chunking, breaks in search results, breaks in bundles |
| Examples that cannot run | Cannot be verified, therefore cannot be trusted |
| Page-level confidence only | Hides the exact uncertainty a reader most needs to see |
| Undated content | The failure mode that destroyed the trustworthiness of the technical web |
| Stub pages counted as coverage | Corrupts the only metric that matters |

---

*Next: [Taxonomy](01-taxonomy.md).*
