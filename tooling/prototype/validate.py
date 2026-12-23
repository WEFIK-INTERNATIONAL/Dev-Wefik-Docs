"""Prototype content validator.

Reference implementation of the checks `wefik validate` must perform. This
is NOT the production tool — that is TypeScript, per
docs/01-architecture/01-tech-stack-decision.md. It exists so Phase 0 starts
from working, tested logic rather than from prose.

What it covers today:
  - page.schema.json conformance (incl. per-type conditional requirements)
  - FM003 source id resolves in the registry
  - FM004 pinned_ref present
  - FM005 tags exist in tags.yaml
  - FM006 topic exists in topics.yaml
  - FM007 compat target exists in targets.yaml
  - FM010 id matches {type}/{domain}/{topic}/{slug}
  - Mode D guard  — a reference-only source may never be cited, in either
                    frontmatter sources[] or compat.targets[].source
  - Licence gate  — a published page may not cite an unverified source

Still to implement (see schemas/README.md):
  FM008 version strings valid under the target's declared scheme
  FM009 related[].target resolves
  FM011 published + normative blocks => >=1 source
  FM012 last_verified not in the future, not before created
  FM013 confidence: verified requires verified_by != sole author
  FM016 licence obligations satisfied
  CV003 since <= until under the target's version ordering
  CV006 reference pages cover the domain's required target set

Usage:
    python3 -I tooling/prototype/validate.py            # whole corpus
    CONTENT_ROOT=content/reference python3 -I tooling/prototype/validate.py
"""
import json, pathlib, re, sys
import yaml
from jsonschema import Draft202012Validator

import os
root = pathlib.Path(__file__).resolve().parents[2]
content_root = pathlib.Path(os.environ.get('CONTENT_ROOT', root / 'content'))
schema = json.loads((root / 'schemas/page.schema.json').read_text())
validator = Draft202012Validator(schema)

topics_doc = yaml.safe_load((root / 'taxonomy/topics.yaml').read_text())
tags_doc   = yaml.safe_load((root / 'taxonomy/tags.yaml').read_text())
targets    = set(yaml.safe_load((root / 'taxonomy/targets.yaml').read_text())['targets'])
registry   = yaml.safe_load((root / 'sources/registry.yaml').read_text())['sources']

def topic_paths(node, prefix=""):
    out = set()
    for key, val in (node or {}).items():
        path = f"{prefix}{key}"
        out.add(path)
        if isinstance(val, dict):
            out |= topic_paths(val.get('topics'), f"{path}/")
    return out

valid_topics = {}
for dom, dval in topics_doc['domains'].items():
    valid_topics[dom] = topic_paths((dval or {}).get('topics'))

valid_tags = set()
for fam in tags_doc['families'].values():
    valid_tags |= set(fam['tags'])

FM = re.compile(r'^---\n(.*?)\n---\n', re.S)
failures = 0
for f in sorted(content_root.rglob('*.mdx')):
    raw = f.read_text()
    m = FM.match(raw)
    if not m:
        print(f"FAIL {f.relative_to(root)}: no frontmatter"); failures += 1; continue
    fm = yaml.safe_load(m.group(1))

    errs = [f"  schema: {e.json_path} — {e.message}" for e in validator.iter_errors(fm)]

    dom = fm.get('domain')
    if fm.get('topic') not in valid_topics.get(dom, set()):
        errs.append(f"  FM006: topic '{fm.get('topic')}' not in taxonomy for domain '{dom}'")
    for t in fm.get('tags') or []:
        if t not in valid_tags:
            errs.append(f"  FM005: tag '{t}' not in tags.yaml")
    for ct in (fm.get('compat') or {}).get('targets', []):
        if ct['target'] not in targets:
            errs.append(f"  FM007: target '{ct['target']}' not in targets.yaml")
        # Compat rows cite sources too, and they are subject to exactly the same
        # registry resolution, Mode D guard and licence gate as frontmatter
        # sources[]. Checking only sources[] left the entire compat dataset --
        # the data behind differentiator D2 -- entering the corpus through a
        # field no licence check inspected.
        cs = ct.get('source')
        if cs is not None:
            if cs not in registry:
                errs.append(f"  FM003: compat source '{cs}' not in registry "
                            f"(target '{ct['target']}')")
            elif registry[cs].get('mode') == 'D':
                errs.append(f"  MODE-D GUARD: compat source '{cs}' is reference-only "
                            f"(target '{ct['target']}')")
            elif not registry[cs].get('licence_verified') and fm.get('status') == 'published':
                errs.append(f"  LICENCE GATE: compat source '{cs}' is licence_verified: false "
                            f"(target '{ct['target']}')")
    for s in fm.get('sources') or []:
        if s['id'] not in registry:
            errs.append(f"  FM003: source id '{s['id']}' not in registry")
        elif registry[s['id']].get('mode') == 'D':
            errs.append(f"  MODE-D GUARD: source '{s['id']}' is reference-only")
        elif not registry[s['id']].get('licence_verified') and fm.get('status') == 'published':
            errs.append(f"  LICENCE GATE: source '{s['id']}' is licence_verified: false")
        if not s.get('pinned_ref'):
            errs.append(f"  FM004: source '{s['id']}' has no pinned_ref")
    expected_id = f"{fm.get('type')}/{dom}/{fm.get('topic')}/{fm.get('slug')}"
    if fm.get('id') != expected_id:
        errs.append(f"  FM010: id should be '{expected_id}'")

    if errs:
        failures += 1
        print(f"FAIL {f.relative_to(root)}")
        print("\n".join(errs))
    else:
        print(f"ok   {f.relative_to(root)}  [{fm['type']}, status={fm['status']}, confidence={fm['confidence']}]")

print()
print(f"{failures} failing page(s)")
sys.exit(1 if failures else 0)
