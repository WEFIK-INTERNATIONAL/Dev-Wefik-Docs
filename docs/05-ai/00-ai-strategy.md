# AI strategy

Two distinct relationships with AI, which must not be conflated:

1. **AI as a consumer** of the corpus — retrieval systems, coding assistants, agents. This is the
   largest strategic opportunity in the project.
2. **AI as a tool** for building the corpus — drafting, normalising, gap-finding. Useful, bounded,
   and dangerous if the bounds slip.

A third relationship is explicitly rejected: **AI as a substitute for verification.** Nothing
reaches `confidence: verified` without a human.

## AI as consumer — the opportunity

A large and growing share of technical lookups are mediated by a model. The developer asks an
assistant; the assistant retrieves; the developer reads a paraphrase. In that chain, what matters
is not how a page looks but whether a retrieved fragment is **correct, complete, scoped and
attributable**.

Existing documentation performs badly in that chain, for structural reasons:

| Problem | Consequence when retrieved |
|---|---|
| Context lives in surrounding prose | A chunk says "it returns null" without naming what "it" is |
| Version scope is implicit or absent | A model states a Python 3.12 behaviour as universal |
| No verification date | Stale content is retrieved and presented as current |
| No provenance | The model cannot cite, so the user cannot check |
| HTML-only | Retrieval requires scraping, which is lossy and fragile |

Every one of those is a design choice we can make differently. That is differentiator **D4**, and
it is the most winnable of the nine because it is a design problem rather than a volume problem.

## The strategic bet

> If the corpus is the **easiest high-quality source for an AI system to ingest and cite
> correctly**, it becomes the default grounding source. Once a reference is embedded in the
> tooling layer, it is infrastructure.

The mechanisms are in [`01-machine-readable-contract.md`](01-machine-readable-contract.md):
pre-chunked content with stable IDs, provenance on every chunk, bulk export, a documented API, an
MCP server, and `llms.txt`.

**We do not build an AI assistant.** We supply the ground truth that other people's assistants
stand on. Building a chat interface would consume the attention the corpus needs and compete with
the companies we want as consumers — see the non-goals.

## AI as a tool — permitted and bounded

| Use | Permitted | Bound |
|---|---|---|
| Drafting prose from a primary source | ✅ | Human verification before publish |
| Normalising ingested content | ✅ | `confidence: inferred`, human review |
| Finding coverage gaps | ✅ | None — pure analysis |
| Generating example candidates | ✅ | Must execute in CI |
| Suggesting `related[]` links | ✅ | Reviewed |
| Summarising for `summary` field | ✅ | Reviewed |
| Checking style-guide conformance | ✅ | None — mechanical |
| **Writing a fact not in a source** | ❌ | Fabrication |
| **Setting `confidence: verified`** | ❌ | Humans only |
| **Publishing without review** | ❌ | Never |
| **Ingesting another model's output as a source** | ❌ | Unverifiable provenance |

The last row is the quiet one. A plausible page generated from a model's parametric memory, with
a source URL attached that the model did not actually read, is **indistinguishable from verified
content** once it is in the corpus. There is no later audit that finds it. This is the single
highest-severity failure mode in the project.

See [`04-provenance-and-trust.md`](04-provenance-and-trust.md).

## The honest risk

AI makes it possible to generate a hundred thousand pages that look like a reference and are not
one. That capability is the project's largest existential risk, not its accelerant.

Every page would have a signature, a parameter table, plausible compat data and a confident tone.
Some fraction would be wrong, and nobody — including us — would know which. The corpus would
become unfalsifiable: too large to audit, too plausible to doubt, and permanently untrustworthy.

The whole governance apparatus exists to prevent exactly that. The bulk-generation guard, the
separate verifier requirement, the sourcing gate, the `confidence` field, the coverage definition
that excludes unverified pages — each one is a specific defence.

**If this project fails, the most likely cause is that someone decided generating 50,000 pages
was faster than verifying 500.** They would be right about the speed.

## What good looks like

- A developer asks an assistant about a Postgres function; it retrieves our chunk, answers
  correctly, scoped to their version, and cites us
- A model fine-tuned or grounded on our corpus is measurably more accurate on technical questions
  than one grounded on scraped web content — measured by the harness in
  [`02-rag-and-embeddings.md`](02-rag-and-embeddings.md)
- Tool builders mirror us rather than scraping, because mirroring is easier
- Our chunks are cited with correct attribution because correct attribution is the path of least
  resistance

## What failure looks like

- The corpus is large, plausible and unverifiable
- AI systems scrape us because our structured surfaces are incomplete
- We publish faster than we verify, and the anti-metrics breach
- A high-profile wrong answer on a security topic reaches a wide audience

Three of those four are preventable by process. The fourth is why the correction SLO is 72 hours.

---

*Next: [Machine-readable contract](01-machine-readable-contract.md).*
