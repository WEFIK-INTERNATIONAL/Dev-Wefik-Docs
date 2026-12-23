# Versioning and compatibility

Compatibility-as-data is differentiator **D2** and one of the few places where a well-understood
model exists (`browser-compat-data`, caniuse) that nobody has generalised beyond browsers. This
document specifies the generalisation.

## Three version axes — keep them separate

| Axis | Versions what | Where it lives |
|---|---|---|
| **Subject** | The thing documented | `compat.targets[]` |
| **Content** | Our page about it | Git history, `last_verified`, `updated` |
| **Schema** | Our data structure | `schema_version` |

Conflating subject and content versioning is the most common documentation architecture mistake.
It produces per-version page trees, which multiply maintenance by version count and fragment
retrieval so that a reader's query matches the wrong version's page.

## Version-spanning pages

**One page documents an entity across all versions.** Differences are expressed as data in
`compat`, plus inline version notes where behaviour (not just availability) differs.

```yaml
compat:
  targets:
    - target: python
      since: "3.4"
      notes: "Keyword-only form added in 3.7"
    - target: pypy
      since: "7.3"
```

### When to split into per-version pages

Only when a single page becomes unreadable. The test:

> If documenting both versions on one page requires more than three inline version conditionals
> in the main behavioural description, split.

Examples that justify a split: Python 2 vs 3 (`str`/`bytes` semantics differ fundamentally),
AngularJS vs Angular (different products sharing a name), Vue 2 vs 3 reactivity.

Examples that do not: a parameter added in a minor release; a default that changed once; a
deprecation.

Splits are recorded per entity with a rationale, because the decision is a judgement call and the
next author needs to know it was made deliberately.

## Targets

A **target** is any versioned thing support can be asserted against. Declared in
[`../../taxonomy/targets.yaml`](../../taxonomy/targets.yaml):

```yaml
targets:
  node:
    name: "Node.js"
    category: runtime
    version_scheme: semver
    current: "24.3.0"
    lts: ["20.x", "22.x"]
    upstream: "https://nodejs.org/dist/index.json"

  python:
    name: "Python"
    category: language
    version_scheme: numeric-dotted
    current: "3.14"
    supported: ["3.10", "3.11", "3.12", "3.13", "3.14"]
    upstream: "https://endoflife.date/api/python.json"

  postgresql:
    name: "PostgreSQL"
    category: database
    version_scheme: major-numeric
    current: "18"

  linux-kernel:
    name: "Linux kernel"
    category: os
    version_scheme: numeric-dotted
```

### Target categories

`language` · `runtime` · `engine` · `browser` · `database` · `os` · `package` · `spec` ·
`tool` · `service`

Categories drive rendering: browsers get a caniuse-style grid; languages get a version timeline;
databases get a table.

### Version schemes

Declared per target because comparison rules differ and getting them wrong silently corrupts
every filter:

| Scheme | Example | Ordering |
|---|---|---|
| `semver` | `18.2.0` | semver precedence |
| `numeric-dotted` | `3.12` | component-wise numeric |
| `major-numeric` | `16` | numeric |
| `calver` | `2024.3` | numeric by component |
| `named` | `Jammy`, `22H2` | explicit ordered list in the target definition |
| `spec-edition` | `ECMA-262 15th` | explicit ordered list |

**`3.10 > 3.9` is false under string comparison and true under every scheme we use.** That is
why the scheme is declared rather than inferred, and why `FM008` validates version strings
against it.

## Support values

| Field | Meaning |
|---|---|
| `since: "3.4"` | Supported from 3.4 onward |
| `since: null` | Never supported |
| `until: "4.0"` | Removed in 4.0 |
| `partial: true` | Supported with caveats — `notes` required |
| `flags: ["--harmony"]` | Requires a flag or feature gate |
| `prefix: "-webkit-"` | Requires a vendor prefix |
| `notes` | Human explanation of a caveat |

Every non-trivial row (`partial`, `flags`, `until`) carries a `source`. A compatibility claim
without a source is the kind of folklore we exist to replace.

## Rendering

| Category | Rendering |
|---|---|
| Browsers | caniuse-style grid, newest-first |
| Languages/runtimes | Horizontal timeline with the supported range highlighted |
| Databases/OS | Compact table |
| Mixed | Grouped by category |

All renderings are accessible as tables with real headers, work without JavaScript, and never
convey support by colour alone — a support state is always also a word or symbol.

## The reader-facing feature this unlocks

A global **"target lens"**: a reader sets their environment once (`node@20`, `python@3.9`,
`postgresql@14`) and the entire site adapts:

- Entities unavailable in that version are marked
- Compat tables highlight the reader's column
- Search can filter to "true for my version"
- Recipes and guides warn when they require something newer

Implemented client-side from static data, persisted in `localStorage`, with no server involvement
and no reader identity. It is the single most useful feature the compat model enables and it is
*only* possible because compatibility is data rather than prose.

## Data sourcing

| Source | Use |
|---|---|
| `mdn/browser-compat-data` | Browser targets — CC0, directly usable, authoritative |
| `endoflife.date` | Release/EOL dates for many targets |
| Upstream release notes | Primary source for feature availability |
| Upstream source history | Definitive when release notes are silent |

BCD is CC0, which means we can use it directly with attribution as a courtesy rather than an
obligation. For non-browser targets there is **no existing dataset** — building it is a
significant part of the project's value and a significant part of its cost. That asymmetry
should be understood up front: web compat data is free, everything else we author.

## Maintenance

- A nightly job checks target `current` versions against upstream feeds and opens an issue when a
  new major release appears
- A new major release of a target triggers a re-verification sweep for pages whose
  `verified_against` names an older major
- Compat rows with `until` set are checked against the deprecation policy of the upstream

## Validation

| Code | Rule |
|---|---|
| `CV001` | `target` exists in `targets.yaml` |
| `CV002` | Version strings valid under the target's scheme |
| `CV003` | `since` ≤ `until` under the scheme's ordering |
| `CV004` | `partial: true` requires `notes` |
| `CV005` | `flags` and `prefix` require a `source` |
| `CV006` | Reference pages cover every target in their domain's required target set, or state why not |

---

*Next: [Translation and i18n](07-translation-i18n.md).*
