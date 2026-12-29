#!/usr/bin/env python3
"""
Rust std reference extractor.

Reads rustdoc JSON (nightly, --output-format json) and writes .mdx reference
pages for a chosen std type's methods.

Usage (option — default):
    python3 tooling/src/rust-extract.py \\
        --json /path/to/core.json \\
        --out content/reference/languages/rust/std/option \\
        --date 2026-12-29 \\
        --handle wefik-planning

Usage (result):
    python3 tooling/src/rust-extract.py \\
        --json /path/to/core.json \\
        --out content/reference/languages/rust/std/result \\
        --crate core --module result --type Result \\
        --date 2026-12-29 --handle wefik-planning

Usage (vec — requires alloc.json):
    python3 tooling/src/rust-extract.py \\
        --json /path/to/alloc.json \\
        --out content/reference/languages/rust/std/vec \\
        --crate alloc --module vec --type Vec \\
        --date 2026-12-29 --handle wefik-planning

The JSON must be produced by:
    rustdoc +nightly -Z unstable-options --output-format json \\
        --edition 2024 --crate-name <crate> --crate-type lib \\
        $RUSTUP_HOME/toolchains/nightly-*/lib/rustlib/src/rust/library/<crate>/src/lib.rs

No facts are invented: every signature, since-version and existence fact
comes directly from the JSON. Items absent from or unstable in the JSON are
not written.
"""

import argparse
import json
import os
import re
import sys
from typing import Any


# ---------------------------------------------------------------------------
# Type rendering — converts rustdoc JSON type descriptors to Rust syntax.
# Keeps generics readable; bails to "..." for forms not seen in Option.
# ---------------------------------------------------------------------------

def render_type(t: Any, depth: int = 0) -> str:
    """Render a rustdoc JSON type descriptor as a Rust type string."""
    if depth > 8:
        return "..."
    if not isinstance(t, dict):
        return "..."

    if "primitive" in t:
        return t["primitive"]

    if "generic" in t:
        return t["generic"]

    if "borrowed_ref" in t:
        ref = t["borrowed_ref"]
        inner = render_type(ref.get("type", {}), depth + 1)
        lt = f"'{ref['lifetime']} " if ref.get("lifetime") else ""
        mut = "mut " if ref.get("is_mutable") else ""
        return f"&{lt}{mut}{inner}"

    if "resolved_path" in t:
        rp = t["resolved_path"]
        name = rp.get("path", "?")
        # Strip crate prefix if present (e.g. "core::option::Option" -> "Option")
        if "::" in name:
            name = name.rsplit("::", 1)[-1]
        args = rp.get("args", {})
        ab = args.get("angle_bracketed", {}) if args else {}
        type_args = [a["type"] for a in ab.get("args", []) if "type" in a]
        if type_args:
            rendered = ", ".join(render_type(a, depth + 1) for a in type_args)
            return f"{name}<{rendered}>"
        return name

    if "tuple" in t:
        types = [render_type(tt, depth + 1) for tt in t["tuple"]]
        return f"({', '.join(types)})"

    if "slice" in t:
        return f"[{render_type(t['slice'], depth + 1)}]"

    if "array" in t:
        arr = t["array"]
        inner = render_type(arr.get("type", {}), depth + 1)
        length = arr.get("len", "_")
        return f"[{inner}; {length}]"

    if "raw_pointer" in t:
        rp = t["raw_pointer"]
        mut = "mut" if rp.get("is_mutable") else "const"
        return f"*{mut} {render_type(rp.get('type', {}), depth + 1)}"

    if "impl_trait" in t:
        # Simplified: just show "impl Trait" using the first bound name
        bounds = t["impl_trait"]
        names = []
        for b in bounds:
            tb = b.get("trait_bound", {})
            tr = tb.get("trait", {})
            if isinstance(tr, dict) and "path" in tr:
                p = tr["path"]
                names.append(p.rsplit("::", 1)[-1] if "::" in p else p)
        if names:
            return f"impl {' + '.join(names)}"
        return "impl ..."

    if "qualified_path" in t:
        qp = t["qualified_path"]
        self_type = render_type(qp.get("self_type", {}), depth + 1)
        trait_ = qp.get("trait", {})
        name = qp.get("name", "?")
        if isinstance(trait_, dict) and "path" in trait_:
            tp = trait_["path"].rsplit("::", 1)[-1]
            return f"<{self_type} as {tp}>::{name}"
        return f"{self_type}::{name}"

    # Unknown form — be honest
    return "..."


def render_self(type_desc: Any) -> str:
    """Render the self receiver type (self / &self / &mut self / pin)."""
    if not isinstance(type_desc, dict):
        return "self"
    if type_desc.get("generic") == "Self":
        return "self"
    if "borrowed_ref" in type_desc:
        ref = type_desc["borrowed_ref"]
        inner = ref.get("type", {})
        if inner.get("generic") == "Self":
            return "&mut self" if ref.get("is_mutable") else "&self"
        # e.g. Pin<&mut Self>
        return render_type(type_desc)
    if "resolved_path" in type_desc:
        return render_type(type_desc)
    return "self"


# ---------------------------------------------------------------------------
# Generics — render <T, U, F: Bound> from the generics block
# ---------------------------------------------------------------------------

def render_bound(b: Any) -> str:
    """Render a single bound."""
    if not isinstance(b, dict):
        return ""
    if "trait_bound" in b:
        tb = b["trait_bound"]
        tr = tb.get("trait", {})
        if isinstance(tr, dict):
            path = tr.get("path", "?")
            name = path.rsplit("::", 1)[-1] if "::" in path else path
            args = tr.get("args", {})
            ab = args.get("angle_bracketed", {}) if args else {}
            type_args = [a["type"] for a in ab.get("args", []) if "type" in a]
            par = args.get("parenthesized", {}) if args else {}
            if par:
                # Fn-trait: render as FnOnce(A, B) -> C
                inputs = [render_type(x) for x in par.get("inputs", [])]
                out = par.get("output")
                ret = f" -> {render_type(out)}" if out else ""
                return f"{name}({', '.join(inputs)}){ret}"
            if type_args:
                rendered = ", ".join(render_type(a) for a in type_args)
                return f"{name}<{rendered}>"
            return name
    if "lifetime" in b:
        return f"'{b['lifetime']}"
    if "use_bound" in b:
        return ""
    return ""


def render_generics(generics: dict) -> str:
    """Render generic parameters and where-clauses as a brief string."""
    params = generics.get("params", [])
    if not params:
        return ""

    # Build param list
    param_strs = []
    for p in params:
        name = p["name"]
        kind = p.get("kind", {})
        if "type" in kind:
            bounds = kind["type"].get("bounds", [])
            bound_strs = [b for b in (render_bound(b) for b in bounds) if b]
            if bound_strs:
                param_strs.append(f"{name}: {' + '.join(bound_strs)}")
            else:
                param_strs.append(name)
        elif "lifetime" in kind:
            param_strs.append(f"'{name}")
        else:
            param_strs.append(name)

    # Where predicates — append inline to the generics string
    # (some are already captured in param bounds above; skip duplicates)
    where_preds = generics.get("where_predicates", [])
    extra = []
    for wp in where_preds:
        bp = wp.get("bound_predicate", {})
        ty = bp.get("type", {})
        bounds = bp.get("bounds", [])
        ty_str = render_type(ty)
        # Only show if the type is a known generic param not already bounded
        if bounds and ty_str not in [p.split(":")[0].strip() for p in param_strs]:
            bound_strs = [b for b in (render_bound(b) for b in bounds) if b]
            if bound_strs:
                extra.append(f"{ty_str}: {' + '.join(bound_strs)}")
        elif bounds and ":" not in next((p for p in param_strs if p.startswith(ty_str)), ""):
            bound_strs = [b for b in (render_bound(b) for b in bounds) if b]
            if bound_strs:
                # update existing param or add where clause
                for i, ps in enumerate(param_strs):
                    if ps == ty_str:
                        param_strs[i] = f"{ty_str}: {' + '.join(bound_strs)}"
                        break

    result = f"<{', '.join(param_strs)}>"
    if extra:
        result += f" where {', '.join(extra)}"
    return result


# ---------------------------------------------------------------------------
# Const-stability check
# ---------------------------------------------------------------------------

def is_stable_const(item: dict) -> bool:
    """True only when the item is const AND the const-ness itself is stable.

    The nightly rustdoc JSON marks every future-stable const fn with
    header.is_const=True, but that includes methods whose const-ness is
    gated behind an unstable feature (e.g. const_option_ops for `map`).
    The separate `const_stability` field distinguishes them:
      - {"level": {"stable": {"since": "X.Y.Z"}}} → stable-const → const fn
      - {"level": "unstable"}                      → nightly-only  → plain fn
      - null with is_const=True                    → conservative: plain fn
    """
    if not item.get("inner", {}).get("function", {}).get("header", {}).get("is_const"):
        return False
    cs = item.get("const_stability")
    if not isinstance(cs, dict):
        return False
    level = cs.get("level", {})
    return isinstance(level, dict) and "stable" in level


# ---------------------------------------------------------------------------
# Signature assembly
# ---------------------------------------------------------------------------

def build_signature(item: dict) -> tuple[str, list[tuple[str, str]]]:
    """
    Returns (signature_string, [(param_name, type_string), ...]).
    signature_string is a Rust fn declaration suitable for display.
    The self receiver is NOT in the params list.
    """
    fn = item.get("inner", {}).get("function", {})
    sig = fn.get("sig", {})
    generics = fn.get("generics", {})
    header = fn.get("header", {})

    inputs = sig.get("inputs", [])
    output = sig.get("output")
    gen_str = render_generics(generics)

    # Modifiers — emit "const " only when the const-ness is stable
    is_const = "const " if is_stable_const(item) else ""
    is_unsafe = "unsafe " if header.get("is_unsafe") else ""
    is_async = "async " if header.get("is_async") else ""

    name = item.get("name", "?")

    # Params
    self_str = ""
    param_parts = []
    param_list = []  # (name, type_string)
    for inp in inputs:
        pname, ptype = inp[0], inp[1]
        if pname == "self":
            self_str = render_self(ptype)
        else:
            ty_str = render_type(ptype)
            param_parts.append(f"{pname}: {ty_str}")
            param_list.append((pname, ty_str))

    all_params = []
    if self_str:
        all_params.append(self_str)
    all_params.extend(param_parts)

    ret_str = ""
    if output:
        ret_str = f" -> {render_type(output)}"

    sig_str = f"pub {is_const}{is_unsafe}{is_async}fn {name}{gen_str}({', '.join(all_params)}){ret_str}"
    return sig_str, param_list


# ---------------------------------------------------------------------------
# MDX generation
# ---------------------------------------------------------------------------

DRAFT_BANNER = """\
# ╔════════════════════════════════════════════════════════════════════╗
# ║  DRAFT — SIGNATURES IMPORTED FROM RUSTDOC JSON, NOT YET VERIFIED  ║
# ║                                                                     ║
# ║  Signatures, since-versions and existence facts are imported from   ║
# ║  the rustdoc JSON produced by the nightly Rust toolchain (see the   ║
# ║  extraction note in sources). Every prose description is pending     ║
# ║  human verification against the official Rust documentation.         ║
# ║                                                                      ║
# ║  Before this page may be published, a human verifier must check the  ║
# ║  signature against docs.rust-lang.org, confirm the since-version,    ║
# ║  and set last_verified, verified_against, verified_by and confidence. ║
# ╚════════════════════════════════════════════════════════════════════╝"""


def q(s: str) -> str:
    return json.dumps(s)


def make_mdx(item: dict, path_info: dict, handle: str, date: str,
             type_name: str = "Option", module: str = "option",
             crate: str = "core", nightly_version: str = "1.103.0",
             nightly_date: str = "2026-12-28") -> str:
    name = item.get("name", "?")
    stab = item.get("stability", {})
    level = stab.get("level", {})
    since = level.get("stable", {}).get("since") if isinstance(level, dict) else None
    is_const = is_stable_const(item)
    is_unsafe = item.get("inner", {}).get("function", {}).get("header", {}).get("is_unsafe", False)

    sig_str, param_list = build_signature(item)

    # Build entity ID using the type name
    entity = f"{type_name}.{name}"
    full_entity = f"languages/rust/std/{module}#{entity}"

    # Build slug
    slug = name.replace("_", "-")

    # Title
    title = f"{type_name}::{name}()"

    # Summary
    docs = item.get("docs") or ""
    # First sentence only (before the first blank line or \n\n)
    first_para = docs.split("\n\n")[0].strip() if docs else ""
    first_sentence = first_para.split("\n")[0].strip()
    # Clean up markdown links like [`None`] or [text](url)
    first_sentence = re.sub(r'\[`([^`]+)`\]\([^)]+\)', r'`\1`', first_sentence)
    first_sentence = re.sub(r'\[`([^`]+)`\]', r'`\1`', first_sentence)
    first_sentence = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', first_sentence)
    first_sentence = re.sub(r'\[([^\]]+)\]', r'\1', first_sentence)
    # Strip HTML tags entirely (they cause MDX parse errors)
    first_sentence = re.sub(r'<[^>]*>', '', first_sentence)
    # Remove any remaining angle brackets (Rust type notation not safe in MDX prose)
    first_sentence = first_sentence.replace('<', '').replace('>', '')
    # Remove escape sequences from docs text (backslash-escaped chars)
    first_sentence = first_sentence.replace('\\', '')
    first_sentence = first_sentence.strip().rstrip('.')
    # Truncate if too long (summary max 240 chars)
    if len(first_sentence) > 200:
        first_sentence = first_sentence[:197] + "..."
    if not first_sentence or len(first_sentence) < 10:
        first_sentence = f"Method on `{type_name}` — signature imported from rustdoc JSON; description pending verification."

    # Compat block
    compat_lines = ["compat:"]
    compat_lines.append("  targets:")
    if since:
        compat_lines.append(f"    - target: rust")
        compat_lines.append(f"      since: \"{since}\"")

    compat_block = "\n".join(compat_lines)

    # Params YAML
    if param_list:
        param_yaml_lines = []
        for pname, ptype in param_list:
            param_yaml_lines.append(f"  - name: {pname}")
            param_yaml_lines.append(f"    type: {q(ptype)}")
            param_yaml_lines.append(f"    required: true")
            param_yaml_lines.append(f"    description: Pending verification.")
        param_yaml = "\n".join(param_yaml_lines)
    else:
        param_yaml = '  - name: (none)\n    type: "—"\n    required: false\n    description: This method takes no arguments.'

    fn = item.get("inner", {}).get("function", {})
    output = fn.get("sig", {}).get("output")
    return_type = render_type(output) if output else "()"

    # Lead paragraph
    lead = f"`{type_name}::{name}` — {first_sentence.rstrip('.')}. This description is derived from the rustdoc JSON import and is not yet verified by a person."
    if lead.count(first_sentence.rstrip('.')) > 1:
        lead = f"`{type_name}::{name}` — description pending verification."

    # Source URL for this module
    source_url = f"https://doc.rust-lang.org/{crate}/{module}/enum.{type_name}.html"
    # For Vec, the URL uses struct not enum
    if type_name == "Vec":
        source_url = f"https://doc.rust-lang.org/{crate}/{module}/struct.{type_name}.html"

    frontmatter = "\n".join([
        "---",
        DRAFT_BANNER,
        "",
        'schema_version: "1.0.0"',
        f'id: "reference/languages/rust/std/{module}/{slug}"',
        "type: reference",
        f"title: {q(title)}",
        f"summary: {q(first_sentence)}",
        f'slug: "{slug}"',
        "domain: languages",
        f'topic: "rust/std/{module}"',
        "entities:",
        f'  - "{full_entity}"',
        "tags: []",
        "difficulty: working",
        "lifecycle: current",
        "status: draft",
        "last_verified: null",
        "verified_against: []",
        "verified_by: null",
        "confidence: unverified",
        "sources:",
        "  - type: source-code",
        '    id: "rustdoc-nightly-core"',
        f'    url: "{source_url}"',
        f'    pinned_ref: "rustdoc JSON nightly {nightly_version} ({nightly_date}), {crate}::{module}::{type_name}::{name}; extracted by tooling/src/rust-extract.py"',
        f'    accessed: "{date}"',
        compat_block,
        "related: []",
        "contributors:",
        f'  - handle: "{handle}"',
        "    role: author",
        f'created: "{date}"',
        f'updated: "{date}"',
        "authoring:",
        "  ai_assisted: true",
        f'  drafted: "{date}"',
        "---",
    ])

    body = "\n".join([
        "",
        "import { Signature, Params, Returns, Compat } from '@/components';",
        "",
        lead,
        "",
        '<Signature lang="rust">',
        f"{{`{sig_str}`}}",
        "</Signature>",
        "",
        "## Parameters",
        "",
        "<Params>",
        param_yaml,
        "</Params>",
        "",
        "## Return value",
        "",
        f'<Returns type="{return_type}">',
        "Pending verification.",
        "</Returns>",
        "",
        "## Compatibility",
        "",
        f'<Compat entity="{full_entity}" />',
        "",
    ])

    return frontmatter + "\n" + body


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--json", required=True, help="Path to <crate>.json from rustdoc")
    ap.add_argument("--out", required=True, help="Output directory for .mdx files")
    ap.add_argument("--date", default="2026-12-29", help="ISO date for created/updated/accessed")
    ap.add_argument("--handle", default="wefik-planning", help="Contributor handle")
    ap.add_argument("--crate", default="core", help="Crate name in paths[] (default: core)")
    ap.add_argument("--module", default="option", help="Module name in paths[] (default: option)")
    ap.add_argument("--type", dest="type_name", default="Option", help="Type name in paths[] (default: Option)")
    ap.add_argument("--nightly-version", default="1.103.0", help="Nightly version for pinned_ref")
    ap.add_argument("--nightly-date", default="2026-12-28", help="Nightly build date for pinned_ref")
    ap.add_argument("--dry-run", action="store_true", help="Print filenames only, write nothing")
    args = ap.parse_args()

    with open(args.json) as f:
        data = json.load(f)

    index = data["index"]
    paths = data.get("paths", {})

    # Collect stable methods for the specified crate::module::Type
    methods: list[tuple[str, dict, dict]] = []
    for oid, path_info in paths.items():
        if not isinstance(path_info, dict):
            continue
        path = path_info.get("path", [])
        if (
            len(path) == 4
            and path[0] == args.crate
            and path[1] == args.module
            and path[2] == args.type_name
            and path_info.get("kind") == "function"
        ):
            item = index.get(oid) or index.get(str(oid))
            if not item:
                continue
            stab = item.get("stability") or {}
            level = stab.get("level") or {}
            if isinstance(level, dict) and "stable" in level:
                methods.append((path[3], item, path_info))

    methods.sort(key=lambda x: x[0])
    print(f"Found {len(methods)} stable {args.type_name} methods", file=sys.stderr)

    os.makedirs(args.out, exist_ok=True)

    written = 0
    for mname, item, path_info in methods:
        slug = mname.replace("_", "-")
        mdx = make_mdx(
            item, path_info, args.handle, args.date,
            type_name=args.type_name,
            module=args.module,
            crate=args.crate,
            nightly_version=args.nightly_version,
            nightly_date=args.nightly_date,
        )
        outpath = os.path.join(args.out, f"{slug}.mdx")
        if args.dry_run:
            print(outpath)
        else:
            with open(outpath, "w") as f:
                f.write(mdx)
            written += 1
            print(f"  wrote {outpath}", file=sys.stderr)

    if not args.dry_run:
        print(f"Done: {written} files written to {args.out}", file=sys.stderr)


if __name__ == "__main__":
    main()
