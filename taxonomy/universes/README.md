# Entity universes

One file per topic, declaring the full set of documentable entities **before** authoring begins.

## Why this exists

Coverage without a denominator is not a metric. "We have 400 Python pages" means nothing. "We
cover 400 of the 612 public entities in these modules" means something, and it tells a
contributor exactly where to help.

Declaring the universe first also means the denominator cannot be quietly chosen later to make
the numerator look good.

## Declaring a universe

1. Find the authoritative enumeration: `__all__`, a spec index, a header file, `--help` output,
   a protocol registry, a stdlib listing
2. Pin it — commit SHA, spec edition, release tag
3. List every entity with its `kind`
4. Assign tranches (1 = the working set, 2 = specialist, 3 = completeness)
5. Assign an initial `prominence` for search ranking
6. Commit before writing the first page

## Tranche assignment

A judgement call, made by the domain owner and informed by search-query data, upstream usage
statistics and ecosystem surveys. Recorded in the file with a rationale, because the next person
needs to know it was deliberate.

Revisited quarterly. Repeated zero-result searches for a tranche-3 entity mean it is mis-tranched.

## Naming

`{domain}-{topic-path-with-hyphens}.yaml` — e.g. `languages-python-stdlib-collections.yaml`.
