# Page types

Six types. Each answers a different question, has its own required blocks, its own layout and its
own quality bar. The type is declared in frontmatter and determines validation.

**Why six and not one flexible template:** a reader who wants syntax recall and a reader who wants
exact semantics want *different pages*, and forcing both through one layout serves neither. Also,
typed pages validate — a reference page missing its parameter table fails the build, which a
generic template could never catch.

| Type | Question | Length | Required blocks |
|---|---|---|---|
| `reference` | "What exactly does this do?" | 300–3,000 words | signature, params, returns, compat, example |
| `concept` | "How does this work, and why?" | 800–5,000 | prose, diagram or comparison, example |
| `guide` | "How do I accomplish X?" | 500–2,500 | steps, example, caveat |
| `tutorial` | "Teach me this from zero." | 1,000–6,000 | steps, example, checkpoint |
| `recipe` | "Give me the working snippet." | 100–600 | example, caveat |
| `cheatsheet` | "Remind me of the syntax." | n/a (density-bound) | syntax-card × n |

---

## `reference`

The backbone of the corpus. One entity, documented exhaustively.

**Structure, in order:**
1. Title: the entity name, exactly as upstream spells it
2. One-sentence summary — what it does, plainly
3. `signature` block — formal, language-appropriate
4. `params` table — name, type, required, default, description
5. `returns` — type and meaning
6. `errors` — conditions and exception types
7. `compat` — the support matrix
8. `example` × 1–5 — minimal first, realistic after
9. `caveat` — surprising behaviour, footguns
10. `performance`, `security` — where applicable
11. Relationships — see also, alternatives, replaced by

**Quality bar for reference grade:**
- Every parameter documented, including optional ones and their defaults
- Every documented error condition present
- Compat covering every declared target for the entity's domain
- At least one runnable, CI-verified example
- Every normative claim sourced to a primary source
- `confidence: verified` on all normative blocks

**Anti-pattern:** a page that explains *why* you would use the entity before stating *what* it
does. The reader is here because they already decided to use it.

---

## `concept`

Explains a mechanism, model or idea. This is where real understanding lives and where most
documentation is weakest, because it is the hardest to write.

**Structure:**
1. Title: the concept
2. One-paragraph answer — what it is, why it exists
3. The mental model — often a diagram
4. How it actually works — mechanism, not metaphor
5. Worked example
6. Comparison with alternatives
7. Common misconceptions — explicitly named and corrected
8. When it breaks down — limits, failure modes

**Quality bar:**
- A reader who finishes can predict behaviour in a case not covered on the page
- Metaphors are labelled as metaphors and their limits stated
- "Common misconceptions" is populated — if nothing is commonly misunderstood, the page is
  probably describing something trivial

**Anti-pattern:** an analogy with no mechanism behind it. "Think of it like a post office" without
describing the actual protocol teaches nothing a reader can act on.

---

## `guide`

Task-oriented. The reader knows what they want to achieve and needs the path.

**Structure:**
1. Title: "How to {task}" or "{Task}"
2. What this achieves, and the prerequisites
3. Decision point — if there are multiple valid approaches, say which and why this one
4. `steps` — numbered, each with verifiable outcome
5. Complete working result
6. Caveats, failure modes, how to verify it worked
7. Where to go next

**Quality bar:**
- Each step has an observable outcome — "you should see X"
- The final result is complete and runnable, not a fragment
- Prerequisites are explicit and version-scoped
- Failure modes include the *actual* error messages a reader will see

**Anti-pattern:** a guide that starts from an undeclared state. "First, configure your database"
assumes a database.

---

## `tutorial`

Teaching from zero. The only type with a pedagogical obligation. This is the type W3Schools
serves and the type we must serve *correctly*.

**Structure:**
1. What you will build, shown up front — ideally a screenshot or output sample
2. What you need before starting, with versions
3. Progressive steps, each building on the last
4. `checkpoint` blocks — "at this point your code should look like this, and running it prints X"
5. Explanation interleaved, not front-loaded
6. The complete finished artefact
7. Exercises, with answers
8. What to learn next

**Quality bar:**
- A reader with the stated prerequisites and nothing else can complete it
- Every checkpoint is verifiable by the reader without judgement
- Teaches **current best practice**, never the easiest-to-explain outdated pattern
- Code evolves to the final state; no rewriting the same file three different ways without saying why

**Anti-pattern — and the specific failure we exist to correct:** teaching a deprecated or unsafe
pattern because it is easier to explain. String-concatenated SQL, `var`, synchronous I/O in a
request handler, `md5` for passwords. A tutorial that is easy and wrong is the most damaging page
type we can publish, because beginners cannot detect it and it propagates for years.

---

## `recipe`

The answer to a specific question, minimal ceremony. Targets what people currently get from
Stack Overflow, with provenance and currency attached.

**Structure:**
1. Title: the question, phrased as a reader would search it
2. The answer — code first, within the first screen
3. Brief explanation of *why* it works
4. Caveats and when not to use it
5. Link to the reference page for the entities involved

**Quality bar:**
- Code visible without scrolling
- Runnable as given — complete imports, no `...`
- Caveats present. A recipe with no caveats is usually hiding one
- Version scope stated

**Anti-pattern:** three paragraphs of context before the code. The reader came for the code.

---

## `cheatsheet`

Dense syntax recall. Benchmarked against devhints — if ours is less scannable, ours is wrong.

**Structure:**
- Multi-column cards grouped by task
- Syntax, terse description, nothing else
- No prose transitions
- Links to reference pages for depth

**Quality bar:**
- Fits a reasonable screen for the common subset, or is clearly sectioned
- Every item links to its reference page
- Generated from entity data where possible, so it cannot drift from the reference
- Carries its own `last_verified` — a stale cheatsheet is a confident lie in dense form

**Anti-pattern:** a cheatsheet maintained by hand that diverges from the reference pages. Generate
what can be generated.

---

## Choosing a type

```
Is it about one entity's exact behaviour?       → reference
Is it explaining how something works?           → concept
Does the reader have a task to complete?        → guide
Is the reader learning from zero?               → tutorial
Is it one specific question + snippet?          → recipe
Is it syntax recall for someone who knows it?   → cheatsheet
```

If a page needs two types, it is two pages. The most common case is a guide that drifts into
concept explanation — split it and link, because the reader who wants the task does not want the
essay, and vice versa.

## Layout contract

Each type has a layout in `src/layouts/`, a seed example in [`../../content/`](../../content/),
and a template in [`../../templates/`](../../templates/). The seed pages are CI fixtures: they are
built, validated, a11y-tested and budget-checked on every commit, so a layout regression is caught
immediately rather than at the next content push.

---

*Next: [Frontmatter spec](03-frontmatter-spec.md).*
