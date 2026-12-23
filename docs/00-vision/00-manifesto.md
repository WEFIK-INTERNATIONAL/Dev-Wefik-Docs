# Manifesto

## The problem is not that information is missing

Almost everything a developer needs to know is already written down somewhere. The problem is
that it is written down *many times*, at *different levels of quality*, with *no indication of
which copy is current*, in *formats designed for one reading surface*, and *without any shared
structure* that would let a machine — or a hurried human — tell the authoritative statement
from the stale one.

A developer in 2026 looking up how a language feature behaves will typically encounter, in the
first page of results: a vendor reference page that is accurate but incomplete, an aggregator's
mirror of that page that is six months behind, a tutorial site that is accurate for a version
released in 2015, three blog posts of unknown provenance, a Q&A answer from 2013 with 4,000
upvotes that is now actively wrong, and an AI-generated summary that averaged all of the above.

The information was not missing. The *judgement* was missing.

## What has changed

Two things changed recently enough that no existing reference was designed for them.

**First, most reads are now mediated.** A large and rapidly growing share of technical lookups
never reach a human eye as a web page. They are retrieved, chunked, embedded, re-ranked and
summarised by a model, and the human reads the model's paraphrase. Every reference site built
before this was optimised for a human scanning a rendered page — navigation chrome, prose
transitions, implicit context from surrounding pages. None of that survives chunking. The
structure that matters now is the structure a retrieval system can see.

**Second, the half-life of technical knowledge has collapsed.** Ecosystems that used to move
on multi-year cycles now ship breaking changes quarterly. A reference architecture whose
update loop assumes annual revision produces, with perfect reliability, a corpus of confident
falsehoods. Freshness is no longer a nice-to-have attribute of a knowledge base. It is the
primary engineering constraint.

## The thesis

> A technical knowledge base should be built as a **database of verified claims about
> software**, which *renders* as a website, rather than as a website that happens to contain
> knowledge.

Everything in this plan follows from that sentence.

If knowledge is a database of claims, then:

- Every claim has **provenance** — what primary source it came from, and who checked it
- Every claim has **currency** — when it was last verified, and against which version
- Every claim has **scope** — which versions, platforms and environments it is true for
- Every claim has **structure** — a type, a parent entity, relationships to other claims
- Every claim has **confidence** — verified, inferred, or unverified, stated explicitly

And then a website, an offline archive, a JSON API, a search index, an embedding corpus and
an AI retrieval surface are all *projections* of the same data. You build the knowledge once
and publish it everywhere, instead of building a website and bolting an API onto it later.

## Why this is worth doing, honestly

There is a version of this document that claims WEFIK Dev Docs will "replace" MDN, DevDocs,
devhints and W3Schools. That version would be dishonest, and worse, it would produce bad
engineering decisions downstream.

The truth is more specific and more useful:

- **MDN is excellent and we will not out-depth it on web platform APIs for years.** It has two
  decades of expert contribution and institutional backing. What it does *not* do is cover
  languages, databases, protocols, operating systems, build tooling or infrastructure — which
  is most of what a working developer touches.
- **DevDocs solved aggregation and offline access brilliantly** and deliberately stopped
  there: it mirrors upstream docs without unifying their models, so quality varies with the
  upstream. There is no shared taxonomy, no cross-source compatibility view, no verification layer.
- **devhints is the best-designed cheatsheet collection on the web** and is intentionally
  shallow. It is a memory aid, not a reference.
- **W3Schools has enormous reach and enormous accuracy problems**, is proprietary, and is
  structurally incapable of serving as a citable source. It teaches a generation of beginners
  patterns that the rest of the industry then unlearns.

The gap is not "another reference". The gap is a reference that is **unified across ecosystems,
explicit about currency, structured for machines, and open enough to be cited**. Nobody is
occupying that position. That is the position we take.

## What we are actually claiming

That it is possible to build a knowledge base where:

1. A reader can tell, in under two seconds, **how old a claim is and what it was checked against**.
2. A machine can retrieve a **self-contained, attributed, correctly-scoped chunk** without
   needing the surrounding page for context.
3. The same entity — a function, a header, a CLI flag, a protocol message — is documented with
   **the same shape** whether it comes from a language, a framework or an operating system.
4. **Compatibility is a first-class dimension**, not prose: which versions, which runtimes,
   which platforms, expressed as data.
5. Coverage extends from **the ancient to the current** — because real systems run on code
   written decades ago, and the industry's collective documentation of its own past is rotting.

If those five things hold, the knowledge base becomes something new: a reference that other
references, and other *systems*, can build on. That is the destination.

## The standard we hold ourselves to

A knowledge base earns authority exactly once and loses it permanently. One confident wrong
answer about authentication, cryptography, or memory safety costs more trust than a thousand
missing pages earn.

So the operating rule is:

> **It is always better to say "we have not verified this" than to say something plausible.**

Every mechanism in this plan — the frontmatter contract, the source registry, the verification
dates, the confidence levels, the CI gates — exists to make that rule mechanically enforceable
rather than a matter of individual discipline. Discipline does not survive scale. Schemas do.

---

*Next: [Mission and scope](01-mission-and-scope.md) — the boundaries that make this buildable.*
