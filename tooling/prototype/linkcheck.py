"""Prototype internal link checker.

Reference implementation of `wefik links --internal`, which is a BLOCKING
gate: a broken internal link is our bug, unlike an external one.

Checks every relative markdown link in the repository. Skips absolute URLs,
anchors, and site-absolute paths (/domain/topic/), which are runtime routes
rather than files.

Port to TypeScript in Phase 0; do not extend in Python.

Usage:
    python3 -I tooling/prototype/linkcheck.py
"""
import pathlib, re, sys, urllib.parse

root = pathlib.Path(__file__).resolve().parents[2]
LINK = re.compile(r'\[[^\]]*\]\(([^)]+)\)')
skip_prefix = ('http://', 'https://', 'mailto:', '#', 'data:')

broken = []
checked = 0
for f in sorted(list(root.rglob('*.md')) + list(root.rglob('*.mdx'))):
    if '.git/' in str(f):
        continue
    for target in LINK.findall(f.read_text()):
        target = target.split(' ')[0].strip()
        if not target or target.startswith(skip_prefix):
            continue
        # strip anchor and querystring
        path_part = urllib.parse.unquote(target.split('#')[0].split('?')[0])
        if not path_part:
            continue
        # site-absolute URLs (/domain/topic/) are runtime routes, not files
        if path_part.startswith('/'):
            continue
        checked += 1
        resolved = (f.parent / path_part).resolve()
        if not resolved.exists():
            broken.append((f.relative_to(root), target))

print(f"checked {checked} relative links across markdown files")
if broken:
    print(f"\n{len(broken)} BROKEN:\n")
    for src, target in broken:
        print(f"  {src}\n      -> {target}")
    sys.exit(1)
print("all resolve")
