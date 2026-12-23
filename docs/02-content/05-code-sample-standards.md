# Code sample standards

Code samples are the most-copied part of any documentation site. A wrong sample does not just
mislead one reader — it propagates into production systems and into the training data of every
model that reads us.

**Governing rule: every sample is either executed in CI or visibly marked unverified.**

## Requirements

### S1 — Complete and runnable

A reader must be able to copy the sample and run it. That means imports, required setup, and no
`...` placeholders in the critical path.

```js
// ✅
import { readFile } from 'node:fs/promises';

const config = JSON.parse(await readFile('./config.json', 'utf8'));
console.log(config.port);
```

```js
// ❌
const config = JSON.parse(await readFile(...));  // missing import, elided args
```

Where a sample genuinely needs external context (a running database, credentials), it declares it
in a `requires` annotation and a setup fixture lives alongside it.

### S2 — Minimal

The sample demonstrates one thing. No unrelated error handling, no logging framework, no
abstraction that exists to look professional. Noise hides the point and gets copied along with it.

### S3 — Correct and current

- Current best practice for the stated version, not the easiest pattern to explain
- No deprecated APIs unless the page is *about* the deprecated API
- No patterns the ecosystem has moved away from (`var`, callback-style where promises exist,
  synchronous I/O in request paths)

### S4 — Secure by default

**Non-negotiable.** Samples get copied into production.

| Never | Always |
|---|---|
| String-concatenated SQL | Parameterised queries |
| `md5`/`sha1` for passwords | `argon2id` or `bcrypt` |
| Disabled TLS verification | Proper verification; if demonstrating a failure, say so loudly |
| Hardcoded secrets | Environment variables, with a comment |
| `eval` on input | The safe alternative |
| Unvalidated user input into a shell | Argument arrays, no shell |
| Permissive CORS (`*`) in an auth example | Explicit origins |

If a sample *must* show an insecure pattern to explain a vulnerability, it is wrapped in a
`security` block with an explicit "do not use this" marker and a correct counterpart immediately
after. The correct version comes *after* so it is what the reader's eye lands on last.

### S5 — Verified

Every sample is tagged with how it is checked:

```md
```js verify=run target=node@22
// executed in CI, exit code and stdout asserted
```

```sql verify=parse target=postgresql@16
-- parsed/validated, not executed
```

```bash verify=none
# not verifiable in CI — renders an "unverified" marker
# verify=none requires a reason:
# reason: requires a live Kubernetes cluster
```
```

| Mode | Meaning |
|---|---|
| `run` | Executed; stdout/exit code asserted against expected output |
| `parse` | Syntax-checked by the real parser/compiler, not executed |
| `typecheck` | Type-checked only |
| `lint` | Linted against the ecosystem's standard config |
| `none` | Not verifiable — **requires a stated reason**, renders a visible marker |

Target coverage: ≥ 80% of samples at `run` or `parse` by the end of Phase 2. `verify=none`
without a reason fails validation.

### S6 — Annotated, not narrated

Comments explain *why*, not *what*.

```python
# ✅
# bisect keeps the list sorted without a full re-sort on each insert
bisect.insort(scores, new_score)

# ❌
# insert new_score into scores
bisect.insort(scores, new_score)
```

### S7 — Output shown

Where a sample produces output, show it, in a separate block.

```js
console.log([1, 2, 3].reduce((a, b) => a + b, 0));
```

```
6
```

Showing output is what lets a reader confirm they ran it correctly, and it is what lets CI assert
the sample still behaves as documented.

### S8 — Realistic data

No `foo`, `bar`, `baz`. Use data that resembles the domain: a real-looking header value, a
plausible row, an actual error string. `foo` costs the reader a translation step on every line.

**Exception:** where the identifier's name is genuinely irrelevant and a realistic one would imply
false meaning, single letters are fine — mathematical and generic-algorithm contexts especially.

### S9 — Error handling shown honestly

Either handle errors properly or omit handling and say why.

```js
// ✅ — omission is explicit
// Error handling omitted for brevity; see the error-handling guide.
const data = await fetchData();

// ❌ — teaches a harmful pattern
try { await fetchData(); } catch (e) {}
```

A silently swallowed error in a sample teaches a habit that costs real debugging hours.

### S10 — Formatted to ecosystem convention

Formatted with the ecosystem's standard tool at its default settings — Prettier, Black, gofmt,
rustfmt, `clang-format`. Checked in CI. Our aesthetic preferences do not override a community's
conventions; a sample that looks foreign to its ecosystem reads as untrustworthy.

## Multi-language samples

Where an entity has equivalents across languages, show them in a tabbed block ordered by
prominence in that domain. Each variant is verified independently — "it works in Python so it
probably works in Ruby" is exactly the assumption that produces wrong samples.

## Licensing of samples

Code samples authored by us are released under **CC0** (public domain dedication), deliberately
diverging from the CC BY-SA 4.0 that covers prose.

**Reason:** readers copy samples into proprietary codebases. A share-alike obligation on a
five-line snippet is unenforceable in practice, hostile in intent, and would make us unusable in
commercial work. MDN reached the same conclusion for the same reason; it is the right precedent
to follow.

Third-party samples retain their original licence and are attributed per
[`../03-ingestion/05-attribution.md`](../03-ingestion/05-attribution.md).

## Syntax highlighting

Build-time only (Shiki). No runtime highlighter — see the
[performance budget](../01-architecture/07-performance-budget.md). Line highlighting, diff
markers and filename labels are supported and encouraged; they cost nothing at runtime.

## Accessibility

- Code blocks are keyboard-focusable and scrollable
- Copy buttons are labelled and reachable by keyboard
- Horizontal scroll is acceptable; never clip or wrap in a way that changes the code's meaning
- Highlighting never carries meaning by colour alone — diff markers are `+`/`-`, not red/green

---

*Next: [Versioning and compatibility](06-versioning-and-compat.md).*
