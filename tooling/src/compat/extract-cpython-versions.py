#!/usr/bin/env python3
"""
extract-cpython-versions.py — Import Python versionadded facts from CPython RST docs.

MACHINE SOURCE: CPython documentation under Doc/library/, pinned to a specific git tag.
Every version number this script emits comes from a `.. versionadded::` directive in that
RST file. Nothing is inferred or invented. When no directive is present for an entity,
the script records None — the caller decides how to handle missing data.

Usage:
    # Sparse-clone the CPython docs (once):
    mkdir cpython-sparse && cd cpython-sparse
    git init && git remote add origin https://github.com/python/cpython.git
    git config core.sparseCheckout true
    printf 'Doc/library/collections.rst\nDoc/library/functools.rst\nDoc/library/itertools.rst\n' \
        > .git/info/sparse-checkout
    git fetch --depth=1 origin refs/tags/v3.14.4
    git checkout FETCH_HEAD -- Doc/library/collections.rst Doc/library/functools.rst Doc/library/itertools.rst
    cd ..

    # Run the extractor:
    python3 tooling/src/compat/extract-cpython-versions.py cpython-sparse/Doc/library

Output:
    JSON mapping:  { "module_name": { "EntityName": "X.Y" | null, ... }, ... }
    printed to stdout.

Pinned tag: v3.14.4  (SHA 97af9512532f73e0af69b79098f6a9c147145c09)
"""

import re
import json
import sys
from pathlib import Path

# Modules to process and their RST files relative to the doc root.
MODULES = {
    'itertools': 'itertools.rst',
    'collections': 'collections.rst',
    'functools': 'functools.rst',
}

# Top-level entity directives (not methods/attributes which are sub-entities).
TOPLEVEL_ENTITY_RE = re.compile(
    r'^(?P<indent> *)\.\. (?P<kind>function|class|decorator|data)::\s*(?P<sig>\S.*)'
)
VERSIONADDED_RE = re.compile(r'^(?P<indent> *)\.\. versionadded::\s*(?P<ver>\S+)')
# RST section underlines (a line of repeated punctuation).
SECTION_UNDERLINE_RE = re.compile(r'^[-=~^"#*+!$%&]{3,}$')


def _get_indent(line: str) -> int:
    return len(line) - len(line.lstrip())


def _find_content_indent(lines: list[str], start: int) -> int | None:
    """Return the indent of the first real content line inside a directive block.

    Multi-signature directives (e.g. ``.. class:: Counter(**kwargs)`` followed
    by continuation lines at deep indent) make the first non-blank indented line
    unreliable as the content indent.  We pick the minimum indent <= 6 among the
    first several non-blank indented lines; that eliminates continuation lines
    while finding the actual prose indent (typically 3 or 4 for top-level
    directives).
    """
    indents: list[int] = []
    for j in range(start + 1, min(start + 60, len(lines))):
        nl = lines[j]
        if not nl.strip():
            continue
        ni = _get_indent(nl)
        if ni == 0:
            break
        indents.append(ni)
        if len(indents) >= 10:
            break
    if not indents:
        return None
    shallow = [x for x in indents if x <= 6]
    return min(shallow) if shallow else min(indents)


def extract_versionadded(rst_path: Path) -> dict[str, str | None]:
    """Return {entity_name: since_version | None} for each top-level entity.

    Two search patterns:
    1. Backward scan: a module-level ``.. versionadded::`` at indent 0 that
       appears just before the entity definition (before any section underline
       or other entity).  Used for section-level annotations like ChainMap's.
    2. Forward scan: a ``.. versionadded::`` at the entity's content indent,
       scanning forward through the entity block until another top-level entity
       is reached.  Used for directives inside the entity body.

    When no directive is found, the value is None.  This signals "predates the
    versionadded annotation convention" — the caller must decide what to do.
    """
    text = rst_path.read_text(encoding='utf-8')
    lines = text.splitlines()
    result: dict[str, str | None] = {}

    for i, line in enumerate(lines):
        m = TOPLEVEL_ENTITY_RE.match(line)
        if not m or len(m.group('indent')) != 0:
            continue

        raw_name = re.split(r'[\(\s]', m.group('sig'))[0].strip()
        # Skip namedtuple pseudo-entities like ``somenamedtuple._fields``.
        if '.' in raw_name:
            continue

        # --- Strategy 1: backward scan ---
        va_before: str | None = None
        for j in range(i - 1, max(i - 12, -1), -1):
            pl = lines[j]
            stripped = pl.strip()
            if not stripped:
                continue
            if SECTION_UNDERLINE_RE.match(stripped):
                break
            em = TOPLEVEL_ENTITY_RE.match(pl)
            if em and len(em.group('indent')) == 0:
                break
            vm = VERSIONADDED_RE.match(pl)
            if vm and len(vm.group('indent')) == 0:
                va_before = vm.group('ver')
                break

        # --- Strategy 2: forward scan at content indent ---
        content_indent = _find_content_indent(lines, i)
        va_inside: str | None = None
        if content_indent is not None:
            for j in range(i + 1, len(lines)):
                nl = lines[j]
                if not nl.strip():
                    continue
                ni = _get_indent(nl)
                if ni == 0:
                    break
                if ni == content_indent:
                    vm = VERSIONADDED_RE.match(nl)
                    if vm:
                        va_inside = vm.group('ver')
                        break

        result[raw_name] = va_before or va_inside

    return result


def main(doc_root: str) -> None:
    root = Path(doc_root)
    output: dict[str, dict[str, str | None]] = {}
    for mod, rst_file in MODULES.items():
        path = root / rst_file
        if not path.exists():
            print(f'[WARN] {path} not found — skipping {mod}', file=sys.stderr)
            continue
        output[mod] = extract_versionadded(path)
    print(json.dumps(output, indent=2, sort_keys=True))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        print(f'Usage: {sys.argv[0]} <doc-root-dir>', file=sys.stderr)
        sys.exit(1)
    main(sys.argv[1])
