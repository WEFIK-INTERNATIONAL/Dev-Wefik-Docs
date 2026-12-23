# Content

The corpus. One MDX file per page, validated against
[`../schemas/page.schema.json`](../schemas/page.schema.json).

## Layout

```
content/{type}/{domain}/{topic-path}/{slug}.mdx
```

Files a page needs, such as a diagram's `.svg` or the input of a runnable sample, sit next to it.

The page type appears in the file path and in the `id`, but **not** in the public URL — a reader
looking up `reduce` does not care that it is internally typed `reference`.

## The six seed pages

| Type | Page |
|---|---|
| `reference` | [`Array.prototype.reduce()`](reference/languages/javascript/builtins/array/reduce.mdx) |
| `concept` | [What `Cache-Control` actually controls](concept/protocols/http/caching/cache-control-semantics.mdx) |
| `guide` | [Cache headers for static assets](guide/protocols/http/caching/cache-headers-for-static-assets.mdx) |
| `tutorial` | [Counting with `Counter`](tutorial/languages/python/stdlib/collections/counting-with-counter.mdx) |
| `recipe` | [Sum an array](recipe/languages/javascript/builtins/array/sum-an-array.mdx) |
| `cheatsheet` | [Python collections](cheatsheet/languages/python/stdlib/collections/collections.mdx) |

These are **permanent CI fixtures**, not throwaway samples. Every layout is built against them,
every gate runs on them, and a layout regression is caught here before it reaches ten thousand
pages.

## ⚠ All six are unverified

Every seed page carries `status: draft` and `confidence: unverified`, with `verified_by: null`.

They were written from knowledge of the subject at planning time, **not from a verification pass
against a primary source**. That is exactly the state this project refuses to publish, and
labelling it honestly is the point rather than an oversight.

Phase 0 checked them against their sources by machine and corrected six mistakes, among them a sample
that showed `'63'` for a result of `'33'`. That is not verification: a person still has to do every
step below.

Before any of them reaches `status: published`, a human verifier who is not the author must:

1. Open the cited primary source at its `pinned_ref`
2. Check every normative claim on the page against it
3. Confirm every `compat` row
4. Execute every `verify=run` example
5. Set `last_verified`, `verified_against`, `verified_by` and `confidence`

This is the first real exercise of the verification loop, and it is a
[Phase 0 exit condition](../docs/08-roadmap/01-phase-0-foundation.md).

Note also that the sources these pages cite are themselves `licence_verified: false` in
[`../sources/registry.yaml`](../sources/registry.yaml), which independently blocks publication
until the registry review is done.

## Adding a page

```bash
pnpm wefik new reference languages/python/stdlib/collections/counter
```

Then read [`../templates/README.md`](../templates/README.md) and gather your primary sources
**before** you start writing.
