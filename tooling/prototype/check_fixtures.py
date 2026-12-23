"""Assert that validate.py actually REJECTS deliberately-invalid pages.

A validator is only trustworthy if it has been shown to fail. Running it
against good content proves nothing: a validator that returns success
unconditionally passes that test.

Every fixture in fixtures/invalid/ breaks exactly one rule and must be
rejected with the expected error code. Run in CI, so the claim "tested
against deliberately broken input" is substantiated by the repository
rather than asserted in prose.

Usage:
    python3 -I tooling/prototype/check_fixtures.py
"""
import pathlib
import subprocess
import sys

root = pathlib.Path(__file__).resolve().parents[2]
fixtures = pathlib.Path(__file__).resolve().parent / 'fixtures' / 'invalid'
validator = pathlib.Path(__file__).resolve().parent / 'validate.py'

# fixture file -> a substring that MUST appear in the rejection output
EXPECTED = {
    'mode-d-source.mdx':        'MODE-D GUARD',
    'mode-d-compat-source.mdx': 'MODE-D GUARD: compat source',
    'published-unverified.mdx': 'LICENCE GATE',
    'unknown-tag.mdx':          'FM005',
    'unknown-target.mdx':       'FM007',
    'no-pinned-ref.mdx':        'FM004',
}

missing = sorted(set(EXPECTED) - {p.name for p in fixtures.glob('*.mdx')})
if missing:
    print(f"::error::fixtures listed in EXPECTED but absent: {missing}")
    sys.exit(2)
extra = sorted({p.name for p in fixtures.glob('*.mdx')} - set(EXPECTED))
if extra:
    print(f"::error::fixtures with no expected error recorded: {extra}")
    sys.exit(2)

failures: list[str] = []
for name, expected in sorted(EXPECTED.items()):
    # CONTENT_ROOT makes validate.py walk just this one fixture
    staged = fixtures / name
    r = subprocess.run(
        [sys.executable, '-I', str(validator)],
        capture_output=True, text=True, cwd=root,
        env={'CONTENT_ROOT': str(staged.parent), 'PATH': '/usr/bin:/bin'},
    )
    out = r.stdout + r.stderr
    if r.returncode == 0:
        failures.append(f"{name}: validator ACCEPTED an invalid page (exit 0)")
    elif expected not in out:
        failures.append(f"{name}: rejected, but not for {expected} — got:\n"
                        + "\n".join(f"      {l}" for l in out.splitlines()
                                    if name.replace('.mdx', '') in l or '  ' in l)[:600])
    else:
        print(f"  ok   {name} rejected with {expected}")

if failures:
    print(f"\n{len(failures)} FIXTURE CHECK FAILURE(S):")
    for f in failures:
        print(f"::error::{f}")
    sys.exit(1)

print(f"\n{len(EXPECTED)} invalid fixtures, all correctly rejected")
