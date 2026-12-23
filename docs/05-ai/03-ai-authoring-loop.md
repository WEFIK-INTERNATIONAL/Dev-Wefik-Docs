# AI-assisted authoring loop

How AI is used to build the corpus, and the specific bounds that keep it from destroying the
corpus. This is an operational document — the rules here are enforced, not advisory.

## The governing asymmetry

AI can draft a reference page in seconds. Verifying that page against a primary source takes a
human minutes. **Verification is the bottleneck and it does not get faster.**

Everything below follows from that. Any workflow that increases drafting throughput without
increasing verification throughput increases the unverified backlog, and an unverified backlog in
a reference corpus is indistinguishable from a corpus of confident falsehoods.

## The loop

```
1 SELECT        domain owner picks entities from the declared universe
2 GATHER        human collects primary sources, pins them
3 DRAFT         AI drafts from the gathered sources only
4 STRUCTURE     AI completes frontmatter, blocks, compat skeleton
5 EXECUTE       CI runs every example; failures go back to 3
6 VERIFY        human checks every normative claim against the source
7 REVIEW        second human reviews as a page
8 PUBLISH       merge
```

Stages 2, 6 and 7 are **human-only** and cannot be delegated, automated or batched away.

### Stage 2 — gather, and why it is human

The human collects the primary sources and pins them *before* drafting. The model is given the
source material; it is not asked to recall facts.

This is the single most important control in the loop. A model asked "document
`Array.prototype.reduce`" produces a plausible page from parametric memory. A model asked
"document `Array.prototype.reduce` using this spec section" produces a page grounded in the text
in front of it. The outputs look identical. Only one is verifiable.

### Stage 3 — draft

Constraints given to the drafting model:

- **Use only the provided sources.** If the sources do not answer something, say so, do not fill
  it in
- Mark anything uncertain `confidence: unverified` with a note on what is missing
- No claims about version availability unless a source states it
- Follow the style guide; banned words are checked mechanically afterwards
- Examples must be complete and runnable

### Stage 6 — verify, and why a human must do it

A second human opens the primary source and checks each normative claim. They set
`last_verified`, `verified_against`, `confidence` and `verified_by`.

**A model cannot verify a model.** Asking one model to check another's output against a source
produces agreement, not verification: both are pattern-matching the same plausible shape, and the
failure modes correlate. The output of such a check is a confidence signal with no information in
it, which is worse than no signal because it looks like one.

## Prompting standards

Stored in `tooling/prompts/`, versioned, reviewed like code. Changing an authoring prompt changes
every page drafted afterwards, so prompts are reviewed with the same seriousness as a schema change.

Every authoring prompt includes:

```
- Use ONLY the sources provided below. Do not use prior knowledge about this API.
- If a source does not state something, write "not stated in provided sources"
  rather than inferring it.
- Never state a version number, default value, or error condition that does not
  appear in a provided source.
- Mark every block you are not certain of as confidence: unverified, with a note.
- Follow docs/02-content/04-style-guide.md. Banned words are checked in CI.
- Every code example must be complete and runnable.
```

The second and third lines carry most of the weight. Left unconstrained, a model will supply a
plausible default value or error type because that is what the surrounding structure implies, and
a plausible default value is the hardest kind of error to catch — it is right most of the time.

## Hard limits

| Limit | Value | Rationale |
|---|---|---|
| Max pages per batch | 50 | Keeps review tractable |
| Max concurrent unverified pages | 200 | Caps the backlog |
| First-slice review | Complete before the rest generates | Catches systematic errors at a cost of one slice |
| Verification ratio | ≥ 1 verified page published per page drafted, rolling 30 days | Drafting cannot outrun verification |
| Prerequisite examples | ≥ 20 published reference-grade pages in the type before any bulk generation | Establishes the pattern first |

The **verification ratio** is the circuit breaker. If drafting outpaces verification for 30 days,
bulk generation halts automatically until the backlog clears. It is a hard gate because this is
precisely the failure that is comfortable to allow — the backlog is invisible, the page count
looks great, and the damage surfaces a year later.

## What AI is good at here

Genuinely valuable, and worth using:

| Task | Why it works |
|---|---|
| **Structural completion** | Turning a verified prose description into a `params` table — mechanical and checkable |
| **Consistency sweeps** | Finding style drift, missing fields, inconsistent terminology across thousands of pages |
| **Gap analysis** | Comparing a declared universe against published pages |
| **Example generation** | Candidates that CI then executes — the execution is the verification |
| **Cross-reference suggestion** | Proposing `related[]` edges for human confirmation |
| **Normalisation** | Mapping ingested content into our shape |
| **Review assistance** | Flagging unsourced claims, banned words, missing scope for a human reviewer |

Note the pattern: AI is strongest where **its output is mechanically checkable** — a table that
validates, an example that runs, a field that is present or absent. It is weakest, and most
dangerous, where output is only checkable by someone reading a specification.

## What AI must never do

1. Supply a fact that is not in a provided source
2. Set `confidence: verified`
3. Approve a pull request
4. Resolve a conflict between sources
5. Decide tranche priority, or what to document
6. Write security guidance without expert review
7. Act as the second reviewer

Item 6 is specific and deliberate: security content has an asymmetric cost of error. A wrong
parameter description wastes an afternoon; wrong cryptographic guidance ends up in production and
stays there.

## Audit trail

Every AI-assisted page records, in frontmatter:

```yaml
authoring:
  ai_assisted: true
  model: "<model-id>"
  prompt_version: "authoring/reference@3"
  drafted: "2026-12-10"
  human_verified_by: "handle"
  human_reviewed_by: "handle"
```

Published in the API. Readers can see how a page was made.

**Why disclose:** if a systematic error is later found in pages drafted with a particular
prompt version, this field is what makes the blast radius queryable instead of archaeological.
It is also simply honest, and a project whose core claim is verifiability cannot be coy about its
own process.

## Review weighting

AI-assisted pages get **more** review scrutiny, not less:

- Every normative claim checked, not sampled
- Compat rows checked individually against sources
- Examples read for subtle wrongness, not only for execution success
- Confident-sounding claims with weak sourcing flagged specifically

Execution success is a weak signal. An example can run perfectly and demonstrate a deprecated
pattern, or produce correct output by coincidence while using the API incorrectly.

---

*Next: [Provenance and trust](04-provenance-and-trust.md).*
