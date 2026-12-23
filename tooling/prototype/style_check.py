"""Prototype style-guide checker — the banned-word gate.

Reference implementation of part of `wefik validate`. Three defects in the
original one-line grep version are fixed here:

  1. `grep -v 'banned'` exempted any line containing the word "banned",
     which is a bypass: `simply <!-- not banned -->` passed. The opt-out is
     now an explicit, auditable `<!-- allow:word -->` on the same line, and
     only for the word named.

  2. Fenced code blocks were scanned. A sample with a variable named `just`,
     or quoted upstream text using `utilize`, failed the build for prose it
     does not contain. Code fences and inline code are stripped first.

  3. `\\bjust\\b` matched "just-in-time". A runtimes, cs or frameworks page
     cannot document JIT compilation without tripping a gate that
     docs/07-operations/00-build-and-deploy.md says may not be disabled.
     Known compound terms are excluded before matching.

Usage:
    python3 -I tooling/prototype/style_check.py
"""
import pathlib
import re
import sys

root = pathlib.Path(__file__).resolve().parents[2]

BANNED = [
    'simply', 'just', 'easily', 'obviously', 'blazing fast', 'seamless',
    'leverage', 'utilize', 'delve', 'supercharge', 'game-changing',
    'cutting-edge', 'revolutionary', 'effortless', 'robust', 'powerful',
]

# Legitimate compounds that contain a banned word. Removed before matching
# rather than special-cased per rule, so the list stays readable.
COMPOUND_EXCEPTIONS = [
    'just-in-time', 'just in time',   # JIT compilation
    'time-just',
]

FENCE = re.compile(r'^```.*?^```', re.S | re.M)
INLINE_CODE = re.compile(r'`[^`\n]*`')
JSX_EXPR = re.compile(r'\{/\*.*?\*/\}', re.S)
FRONTMATTER = re.compile(r'\A---\n.*?\n---\n', re.S)


def strip_non_prose(text: str) -> str:
    """Blank out code and comments, preserving line numbering."""
    def blank(m: re.Match) -> str:
        return re.sub(r'[^\n]', ' ', m.group(0))
    text = FRONTMATTER.sub(blank, text)
    text = FENCE.sub(blank, text)
    text = JSX_EXPR.sub(blank, text)
    text = INLINE_CODE.sub(blank, text)
    return text


violations: list[str] = []
scanned = 0

for f in sorted(pathlib.Path(root / 'content').rglob('*.mdx')):
    scanned += 1
    prose = strip_non_prose(f.read_text())
    for lineno, line in enumerate(prose.splitlines(), start=1):
        haystack = line.lower()
        for ex in COMPOUND_EXCEPTIONS:
            haystack = haystack.replace(ex, ' ' * len(ex))
        for word in BANNED:
            if not re.search(rf'\b{re.escape(word)}\b', haystack):
                continue
            # Explicit, auditable opt-out, naming the specific word.
            if f'<!-- allow:{word} -->' in line:
                continue
            violations.append(
                f"{f.relative_to(root)}:{lineno}: banned word '{word}'"
            )

print(f"scanned {scanned} content files for {len(BANNED)} banned words")

if violations:
    print(f"\n{len(violations)} VIOLATION(S):")
    for v in violations:
        print(f"::error::{v}")
    print("\nSee docs/02-content/04-style-guide.md. To keep a word in one "
          "specific line, add <!-- allow:word --> to that line and explain "
          "it in review.")
    sys.exit(1)

print("no banned words in prose")
