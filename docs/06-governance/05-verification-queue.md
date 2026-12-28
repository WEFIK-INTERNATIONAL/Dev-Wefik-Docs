# Verification queue — clearing the gates before publish

**As of 2026-12-28, 96 reference drafts sit on `main`** — built, with every example executed in
CI (`pnpm verify:examples`), and each adversarially reviewed — but **none are published**, so none
appear on dev.wefik.in. This page is the worklist to take them live.

Nothing in this file is itself a verification. It is the list of verifications a person still has to
perform, plus the exact edits that record them. Two independent gates block publishing, and the
tooling enforces both. See `01-editorial-review.md` and `02-quality-bar.md`.

## Why the drafts are held back

- The production build excludes any page whose `status` is `draft` or `review`
  (`tooling/src/lib/corpus.ts`, `isPublic`). Hard rule #3: no page ships without a rendered
  `last_verified` date.
- The schema will not let a page be marked done while its claims are unconfirmed: `FM002` refuses
  `status: published` without `last_verified`, `verified_against` and `verified_by`, and `FM013`
  refuses `confidence: verified` unless `verified_by` names **someone other than the sole author**
  (`wefik-planning`). The author cannot self-verify — by design.
- Every source in `sources/registry.yaml` is `licence_verified: false`; `wefik sources check` /
  `LC002` block citing until a person records the review.

So publishing is the two human sign-offs below. An agent must not fill these fields: doing so
fabricates the sign-off and defeats the entire promise of the knowledge base.

## Gate 1 — Licence review (once per source)

Only three sources are cited by the current drafts. Confirm each against its actual licence page,
then record the decision in `sources/registry.yaml`. The registry's current licence fields are a
*starting point written from public knowledge*, not a verification (see the banner atop that file).
Worksheet: PR #12 adds `docs/03-ingestion/06-license-review-brief.md` (not yet merged); background in
`../03-ingestion/01-license-compliance.md`.

| Source | Cited by | Claimed (unconfirmed) | The reviewer must |
|---|---|---|---|
| `ecma262` | JavaScript `Array` pages | "Ecma-International-copyright-notice — NOT confirmed as an open licence" | Read the Copyright and Software License section at tc39.es/ecma262; confirm its terms permit the Mode-A authoring done here; set `attribution_text`. **Explicitly flagged as not-confirmed-open — read it with care.** |
| `cpython` | Python `collections` / `functools` / `itertools` pages | `PSF-2.0` (code), plus the docs licence | Confirm **both** the source `LICENSE` and the **documentation** licence — the pages also cite `Doc/library/*.rst`, and the registry warns the docs licence can differ from the repo root. Record the PSF attribution. |
| `bcd` | `Array` pages (compat rows) | `CC0-1.0` | Confirm the `LICENSE` is CC0 — a public-domain dedication, so no attribution is required. |

Per-source edit, once reviewed:

```yaml
  <source>:
    licence_verified: true          # was false
    verified_by: "<your handle>"    # was null
    verified_on: "2026-12-.."       # was null
    attribution_required: <true|false>
    attribution_text: "<text, or null if none required>"
```

## Gate 2 — Per-page verification (once per page, by a non-author)

For each page in the queue below:

1. Open its primary source — the exact `pinned_ref` in the page's frontmatter (spec section, or
   module file plus docs).
2. Check every normative claim against that source: signature, parameters, return value, errors,
   caveats, and each compat `since` row (engine versions against BCD).
3. Run `pnpm wefik grade content/<path> --explain` and confirm the page meets the quality bar; the
   examples already execute in CI.
4. If it holds, apply the publish change-spec and commit.

### Publish change-spec (draft → published)

Exactly these five frontmatter fields change; nothing else:

```yaml
status: draft            →  status: published
last_verified: null      →  last_verified: "2026-12-.."           # the date you checked it
verified_against: []     →  verified_against: ["node@22.23.2"]    # the runtime/spec you checked against
verified_by: null        →  verified_by: "<your handle>"          # NOT wefik-planning (FM013)
confidence: unverified   →  confidence: verified
```

`verified_against` values are `target@version` strings — e.g. `node@22.23.2` for `Array`,
`python@3.14.4` for the stdlib pages, or `ecma262@2026`. Run `pnpm validate` after each flip; `FM002`
and `FM013` reject a change that is missing any field or that is self-verified.

## The queue

The 96 drafts, grouped, each with the sources whose licence must be cleared (Gate 1) before the page
can be verified and published (Gate 2). Tick a box only once a non-author has done the check.

<!-- generated: 96 draft pages across 9 groups -->

### JavaScript · `Array` (reference, 47)

| ✓ | Page | Entity | Sources to clear |
|---|------|--------|------------------|
| ☐ | `array` | Array() constructor | bcd, ecma262 |
| ☐ | `at` | Array.prototype.at() | bcd, ecma262 |
| ☐ | `concat` | Array.prototype.concat() | bcd, ecma262 |
| ☐ | `copywithin` | Array.prototype.copyWithin() | bcd, ecma262 |
| ☐ | `entries` | Array.prototype.entries() | bcd, ecma262 |
| ☐ | `every` | Array.prototype.every() | bcd, ecma262 |
| ☐ | `fill` | Array.prototype.fill() | bcd, ecma262 |
| ☐ | `filter` | Array.prototype.filter() | bcd, ecma262 |
| ☐ | `find` | Array.prototype.find() | bcd, ecma262 |
| ☐ | `findindex` | Array.prototype.findIndex() | bcd, ecma262 |
| ☐ | `findlast` | Array.prototype.findLast() | bcd, ecma262 |
| ☐ | `findlastindex` | Array.prototype.findLastIndex() | bcd, ecma262 |
| ☐ | `flat` | Array.prototype.flat() | bcd, ecma262 |
| ☐ | `flatmap` | Array.prototype.flatMap() | bcd, ecma262 |
| ☐ | `foreach` | Array.prototype.forEach() | bcd, ecma262 |
| ☐ | `from` | Array.from() | bcd, ecma262 |
| ☐ | `fromasync` | Array.fromAsync() | bcd, ecma262 |
| ☐ | `includes` | Array.prototype.includes() | bcd, ecma262 |
| ☐ | `indexof` | Array.prototype.indexOf() | bcd, ecma262 |
| ☐ | `isarray` | Array.isArray() | bcd, ecma262 |
| ☐ | `join` | Array.prototype.join() | bcd, ecma262 |
| ☐ | `keys` | Array.prototype.keys() | bcd, ecma262 |
| ☐ | `lastindexof` | Array.prototype.lastIndexOf() | bcd, ecma262 |
| ☐ | `length` | Array.prototype.length | bcd, ecma262 |
| ☐ | `map` | Array.prototype.map() | bcd, ecma262 |
| ☐ | `of` | Array.of() | bcd, ecma262 |
| ☐ | `pop` | Array.prototype.pop() | bcd, ecma262 |
| ☐ | `push` | Array.prototype.push() | bcd, ecma262 |
| ☐ | `reduce` | Array.prototype.reduce() | bcd, ecma262 |
| ☐ | `reduceright` | Array.prototype.reduceRight() | bcd, ecma262 |
| ☐ | `reverse` | Array.prototype.reverse() | bcd, ecma262 |
| ☐ | `shift` | Array.prototype.shift() | bcd, ecma262 |
| ☐ | `slice` | Array.prototype.slice() | bcd, ecma262 |
| ☐ | `some` | Array.prototype.some() | bcd, ecma262 |
| ☐ | `sort` | Array.prototype.sort() | bcd, ecma262 |
| ☐ | `splice` | Array.prototype.splice() | bcd, ecma262 |
| ☐ | `symbol.iterator` | Array.prototype[Symbol.iterator]() | bcd, ecma262 |
| ☐ | `symbol.species` | Array[Symbol.species] | bcd, ecma262 |
| ☐ | `symbol.unscopables` | Array.prototype[Symbol.unscopables] | bcd, ecma262 |
| ☐ | `tolocalestring` | Array.prototype.toLocaleString() | bcd, ecma262 |
| ☐ | `toreversed` | Array.prototype.toReversed() | bcd, ecma262 |
| ☐ | `tosorted` | Array.prototype.toSorted() | bcd, ecma262 |
| ☐ | `tospliced` | Array.prototype.toSpliced() | bcd, ecma262 |
| ☐ | `tostring` | Array.prototype.toString() | bcd, ecma262 |
| ☐ | `unshift` | Array.prototype.unshift() | bcd, ecma262 |
| ☐ | `values` | Array.prototype.values() | bcd, ecma262 |
| ☐ | `with` | Array.prototype.with() | bcd, ecma262 |

### Python · `collections` (reference)

| ✓ | Page | Entity | Sources to clear |
|---|------|--------|------------------|
| ☐ | `chainmap` | collections.ChainMap | cpython |
| ☐ | `counter` | collections.Counter | cpython |
| ☐ | `defaultdict` | collections.defaultdict | cpython |
| ☐ | `deque` | collections.deque | cpython |
| ☐ | `namedtuple` | collections.namedtuple | cpython |
| ☐ | `ordereddict` | collections.OrderedDict | cpython |
| ☐ | `userdict` | collections.UserDict | cpython |
| ☐ | `userlist` | collections.UserList | cpython |
| ☐ | `userstring` | collections.UserString | cpython |

### Python · `functools` (reference)

| ✓ | Page | Entity | Sources to clear |
|---|------|--------|------------------|
| ☐ | `cache` | functools.cache | cpython |
| ☐ | `cached_property` | functools.cached_property | cpython |
| ☐ | `cmp_to_key` | functools.cmp_to_key | cpython |
| ☐ | `lru_cache` | functools.lru_cache | cpython |
| ☐ | `partial` | functools.partial | cpython |
| ☐ | `partialmethod` | functools.partialmethod | cpython |
| ☐ | `placeholder` | functools.Placeholder | cpython |
| ☐ | `reduce` | functools.reduce | cpython |
| ☐ | `singledispatch` | functools.singledispatch | cpython |
| ☐ | `singledispatchmethod` | functools.singledispatchmethod | cpython |
| ☐ | `total_ordering` | functools.total_ordering | cpython |
| ☐ | `update_wrapper` | functools.update_wrapper | cpython |
| ☐ | `wrapper_assignments` | functools.WRAPPER_ASSIGNMENTS | cpython |
| ☐ | `wrapper_updates` | functools.WRAPPER_UPDATES | cpython |
| ☐ | `wraps` | functools.wraps | cpython |

### Python · `itertools` (reference)

| ✓ | Page | Entity | Sources to clear |
|---|------|--------|------------------|
| ☐ | `accumulate` | itertools.accumulate | cpython |
| ☐ | `batched` | itertools.batched | cpython |
| ☐ | `chain` | itertools.chain | cpython |
| ☐ | `combinations` | itertools.combinations | cpython |
| ☐ | `combinations_with_replacement` | itertools.combinations_with_replacement | cpython |
| ☐ | `compress` | itertools.compress | cpython |
| ☐ | `count` | itertools.count | cpython |
| ☐ | `cycle` | itertools.cycle | cpython |
| ☐ | `dropwhile` | itertools.dropwhile | cpython |
| ☐ | `filterfalse` | itertools.filterfalse | cpython |
| ☐ | `groupby` | itertools.groupby | cpython |
| ☐ | `islice` | itertools.islice | cpython |
| ☐ | `pairwise` | itertools.pairwise | cpython |
| ☐ | `permutations` | itertools.permutations | cpython |
| ☐ | `product` | itertools.product | cpython |
| ☐ | `repeat` | itertools.repeat | cpython |
| ☐ | `starmap` | itertools.starmap | cpython |
| ☐ | `takewhile` | itertools.takewhile | cpython |
| ☐ | `tee` | itertools.tee | cpython |
| ☐ | `zip_longest` | itertools.zip_longest | cpython |

### Other drafts — cheatsheet (1)

| ✓ | Page | Entity | Sources to clear |
|---|------|--------|------------------|
| ☐ | `collections` | Python collections cheatsheet | cpython |

### Other drafts — concept (1)

| ✓ | Page | Entity | Sources to clear |
|---|------|--------|------------------|
| ☐ | `cache-control-semantics` | What Cache-Control actually controls | rfc |

### Other drafts — guide (1)

| ✓ | Page | Entity | Sources to clear |
|---|------|--------|------------------|
| ☐ | `cache-headers-for-static-assets` | How to set cache headers for static assets | rfc |

### Other drafts — recipe (1)

| ✓ | Page | Entity | Sources to clear |
|---|------|--------|------------------|
| ☐ | `sum-an-array` | Sum the numbers in an array | ecma262 |

### Other drafts — tutorial (1)

| ✓ | Page | Entity | Sources to clear |
|---|------|--------|------------------|
| ☐ | `counting-with-counter` | Count things in Python with Counter | cpython |

## Recording a decision

The verification and the licence calls belong to the reviewer. Once a reviewer has actually checked a
page (or read a licence) and states the decision, the recorded edit above may be applied on their
behalf — the human makes the call, the edit only writes it down. An agent must never originate these
values, and must never set `licence_verified: true`, flip a page to `published`, or disable a gate to
make the build pass.
