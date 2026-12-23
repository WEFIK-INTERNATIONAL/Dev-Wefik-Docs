"""Prototype source-registry checker.

Reference implementation of `wefik sources check`. Port to TypeScript in
Phase 0; do not extend in Python.

The distinction this enforces, which is easy to get wrong:

  An UNVERIFIED entry is INCOMPLETE BY DESIGN. Nobody has read the licence
  yet, so `attribution_required`, `attribution_text` and `share_alike` are
  deliberately null. Citation is already blocked by the licence gate in
  validate.py, so an incomplete entry can do no harm. This is a NOTICE.

  A VERIFIED entry must be COMPLETE. The moment `licence_verified` flips to
  true the entry becomes citable, and an entry that is citable without the
  attribution text needed to satisfy its own obligation is a licence
  violation waiting to happen. This is an ERROR, exit code 3.

Getting this wrong in the other direction — failing on every unverified
entry — makes the workflow red from the first commit until all licences
are reviewed. A gate that is red for months is a gate people learn to
ignore, and docs/07-operations/00-build-and-deploy.md is explicit that a
gate may not be disabled to make a build pass. So the gate has to be
right rather than merely strict.

Usage:
    python3 -I tooling/prototype/registry_check.py
"""
import pathlib
import sys

import yaml

root = pathlib.Path(__file__).resolve().parents[2]
VALID_MODES = {'A', 'B', 'C', 'D'}

reg = yaml.safe_load((root / 'sources' / 'registry.yaml').read_text())
sources = reg.get('sources') or {}

errors: list[str] = []
notices: list[str] = []

for key, src in sources.items():
    # ── Always required, verified or not. A source we cannot identify or
    #    classify cannot be reasoned about at all.
    if not src.get('licence_claimed'):
        errors.append(f"{key}: no licence_claimed")
    if 'licence_verified' not in src:
        errors.append(f"{key}: no licence_verified flag")
    if not src.get('url'):
        errors.append(f"{key}: no url")
    mode = src.get('mode')
    if mode not in VALID_MODES:
        errors.append(f"{key}: mode {mode!r} is not one of {sorted(VALID_MODES)}")

    # ── Obligations are required only once the entry is citable.
    if src.get('licence_verified'):
        # The URL the reviewer actually read is an OUTPUT of verification, not
        # an input to it. Requiring it up front invites a guessed URL, and a
        # guessed licence URL is worse than none: a reviewer may follow it,
        # find a plausible-looking page and believe they have verified
        # something. Each entry's notes field says what to confirm instead.
        if not src.get('licence_url'):
            errors.append(f"{key}: licence_verified but no licence_url — "
                          f"record the page you actually read")
        if not src.get('verified_by'):
            errors.append(f"{key}: licence_verified but no verified_by — "
                          f"verification must be attributable to a person")
        if not src.get('verified_on'):
            errors.append(f"{key}: licence_verified but no verified_on")

        if not isinstance(src.get('attribution_required'), bool):
            errors.append(f"{key}: licence_verified but attribution_required is not "
                          f"a boolean — a reviewer must decide this explicitly")
        elif src['attribution_required'] and not src.get('attribution_text'):
            errors.append(f"{key}: attribution is required but no attribution_text — "
                          f"the obligation cannot be rendered")

        if not isinstance(src.get('share_alike'), bool):
            errors.append(f"{key}: licence_verified but share_alike is not a boolean — "
                          f"this determines whether samples can be CC0")
    else:
        notices.append(f"{key}: licence_verified is false — citation blocked "
                       f"(claimed: {src.get('licence_claimed')})")
        if not src.get('notes'):
            errors.append(f"{key}: unverified and no notes — "
                          f"an unreviewed entry must say what needs confirming")

by_mode: dict[str, int] = {}
for src in sources.values():
    by_mode[str(src.get('mode'))] = by_mode.get(str(src.get('mode')), 0) + 1

print(f"{len(sources)} sources: " + ", ".join(f"mode {m}×{n}" for m, n in sorted(by_mode.items())))
print(f"{len(sources) - len(notices)} licence-verified, {len(notices)} awaiting human review")

status = reg.get('registry_status') or {}
if not status.get('licence_review_complete'):
    print("registry_status.licence_review_complete is false — "
          "this is a seed registry, not a reviewed one")

for n in notices:
    print(f"::notice::{n}")

if errors:
    print(f"\n{len(errors)} ERROR(S):")
    for e in errors:
        print(f"::error::{e}")
    sys.exit(3)

print("\nregistry structurally valid")
