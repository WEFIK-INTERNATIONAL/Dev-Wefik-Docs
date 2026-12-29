#!/usr/bin/env npx tsx
/**
 * Go standard library reference extractor.
 *
 * Usage:
 *   npx tsx tooling/src/probe/go-extract.ts <package> <output-dir>
 *
 * Example:
 *   npx tsx tooling/src/probe/go-extract.ts errors content/reference/languages/go/stdlib/errors
 *   npx tsx tooling/src/probe/go-extract.ts strings content/reference/languages/go/stdlib/strings
 *
 * Facts come from two machine sources — never from recall:
 *   1. `go doc <pkg>`  — exported symbol list with full signatures (Mode A: reading source).
 *   2. GOROOT/api/go1*.txt — canonical record of when each API was added to std.
 *
 * Pages produced are draft (status: draft) and unverified. The <Params>/<Returns>/<Signature>
 * blocks are populated from the parsed signatures. <Compat> carries the since version read from
 * the API files; where no entry is found the row is omitted rather than invented.
 *
 * Hard rule (CLAUDE.md §6): if a signature cannot be parsed, the page is written with
 * unverified: true annotations, not with fabricated content.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ── Types ─────────────────────────────────────────────────────────────────────

interface GoParam {
  name: string;
  type: string;
  variadic: boolean;
}

interface GoFunc {
  /** The name as it appears in go doc output: e.g. "Contains" */
  name: string;
  /** Full signature line from go doc, e.g. "func Contains(s, substr string) bool" */
  sig: string;
  /** Parsed parameters, or null when parsing failed. */
  params: GoParam[] | null;
  /** Return type string, or null when parsing failed. */
  returns: string | null;
  /** Go version the symbol was added, e.g. "1.0", "1.13". Null = not found in api files. */
  since: string | null;
  /** True when the signature could not be fully parsed. */
  unverified: boolean;
}

// ── Signature parser ──────────────────────────────────────────────────────────

/** Split a string on top-level commas, respecting () and [] nesting. */
function splitTopLevel(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === ',' && depth === 0) {
      out.push(s.slice(start, i));
      start = i + 1;
    }
  }
  out.push(s.slice(start));
  return out;
}

/**
 * Parse a Go parameter list, handling grouped types like "s, substr string".
 * Returns null when the string is too complex to parse confidently.
 */
function parseGoParams(paramStr: string): GoParam[] | null {
  const trimmed = paramStr.trim();
  if (!trimmed) return [];

  const parts = splitTopLevel(trimmed);
  const result: GoParam[] = [];
  let pendingNames: string[] = [];

  for (const part of parts) {
    const p = part.trim();
    if (!p) continue;

    // Check for variadic prefix
    const variadicMatch = /^(\.\.\.)([\s\S]+)$/.exec(p);
    if (variadicMatch) {
      const type = variadicMatch[2]!.trim();
      result.push({ name: pendingNames.length ? pendingNames.join('_') : 'args', type: `...${type}`, variadic: true });
      pendingNames = [];
      continue;
    }

    // A segment is either "name type" (identifier followed by type) or "name" alone (grouped param).
    // Go identifiers: [a-zA-Z_][a-zA-Z0-9_]*
    // A type can be: string, int, []string, map[K]V, *T, func(...) T, interface{}, error, etc.
    // Heuristic: if the last word is a type-like token, the first token is the name.
    // Otherwise, the whole thing is a name in a grouped list.
    const nameTypeMatch = /^([a-zA-Z_][a-zA-Z0-9_]*)\s+([\s\S]+)$/.exec(p);
    if (nameTypeMatch) {
      const name = nameTypeMatch[1]!;
      const type = nameTypeMatch[2]!.trim();
      // Flush any pending grouped names with this type
      for (const pn of pendingNames) result.push({ name: pn, type, variadic: false });
      pendingNames = [];
      result.push({ name, type, variadic: false });
    } else {
      // Could be a bare name (grouped type coming later) or a type itself (unnamed param)
      const isIdent = /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(p);
      if (isIdent) {
        pendingNames.push(p);
      } else {
        // Unnamed parameter (a type with no name)
        for (const pn of pendingNames) result.push({ name: pn, type: p, variadic: false });
        pendingNames = [];
        result.push({ name: `_`, type: p, variadic: false });
      }
    }
  }

  // If there are still pending names with no type, we cannot resolve them
  if (pendingNames.length > 0) return null;

  return result;
}

/**
 * Parse a Go function signature line.
 * Returns null when the signature cannot be parsed (page will be written as unverified).
 *
 * Handles:
 *   func Name(params) returnType
 *   func Name(params) (ret1, ret2)
 *   func Name[T constraint](params) returnType
 */
function parseGoSignature(sig: string): { params: GoParam[] | null; returns: string | null } | null {
  // Strip the "func " prefix and optional generic type parameters
  let rest = sig.trim();
  if (!rest.startsWith('func ')) return null;
  rest = rest.slice('func '.length);

  // Strip function name
  const nameMatch = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest);
  if (!nameMatch) return null;
  rest = rest.slice(nameMatch[0].length);

  // Strip generic type parameters [T constraint, ...]
  if (rest.startsWith('[')) {
    let depth = 0;
    let i = 0;
    for (; i < rest.length; i++) {
      if (rest[i] === '[') depth++;
      else if (rest[i] === ']') { depth--; if (depth === 0) { i++; break; } }
    }
    rest = rest.slice(i);
  }

  // Extract parameter list
  if (!rest.startsWith('(')) return null;
  let depth = 0;
  let paramEnd = -1;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '(') depth++;
    else if (rest[i] === ')') { depth--; if (depth === 0) { paramEnd = i; break; } }
  }
  if (paramEnd === -1) return null;
  const paramStr = rest.slice(1, paramEnd);
  rest = rest.slice(paramEnd + 1).trim();

  const params = parseGoParams(paramStr);

  // Extract return type
  let returns: string | null = null;
  if (rest) {
    returns = rest;
  }

  return { params, returns };
}

// ── Since-version reader ──────────────────────────────────────────────────────

/**
 * Build a map from function name to the Go version it was added.
 * Reads all GOROOT/api/go1*.txt files; the entry in go1.txt (the initial release) maps to "1.0".
 *
 * Files are processed in chronological order so the first seen version is the earliest.
 * Lines marked //deprecated are skipped (they record deprecation, not addition).
 */
function readSinceMap(goroot: string, pkg: string): Map<string, string> {
  const map = new Map<string, string>();
  const apiDir = join(goroot, 'api');
  let rawFiles: string[];
  try {
    rawFiles = readdirSync(apiDir).filter((f) => /^go1(\.\d+)?\.txt$/.test(f));
  } catch {
    return map;
  }

  // Sort chronologically: go1.txt (1.0) first, then go1.1.txt, go1.2.txt, ..., go1.26.txt
  const withVersion = rawFiles.map((f) => {
    const vm = /^go1(\.(\d+))?\.txt$/.exec(f);
    if (!vm) return null;
    const major = 1;
    const minor = vm[2] ? parseInt(vm[2], 10) : 0;
    return { f, version: `${major}.${minor === 0 ? '0' : minor}`, sort: minor };
  }).filter((x): x is { f: string; version: string; sort: number } => x !== null);
  withVersion.sort((a, b) => a.sort - b.sort);

  const pkgEsc = pkg.replace(/\//g, '\\/');
  const funcRe = new RegExp(`^pkg ${pkgEsc}, func ([A-Za-z_][A-Za-z0-9_]*)`);

  for (const { f, version } of withVersion) {
    const text = readFileSync(join(apiDir, f), 'utf8');
    for (const line of text.split('\n')) {
      // Skip deprecation annotation lines (they are not additions)
      if (line.includes('//deprecated')) continue;
      const m = funcRe.exec(line);
      if (m) {
        const name = m[1]!;
        if (!map.has(name)) map.set(name, version); // keep earliest
      }
    }
  }
  return map;
}

// ── go doc runner ─────────────────────────────────────────────────────────────

/**
 * Run `go doc <pkg>` and extract function signature lines.
 * Returns an array of {name, sig} pairs from the package-level output.
 */
function getGoFunctions(pkg: string): { name: string; sig: string }[] {
  const result = spawnSync('go', ['doc', pkg], { encoding: 'utf8', timeout: 30_000 });
  if (result.status !== 0 || !result.stdout) {
    throw new Error(`go doc ${pkg} failed: ${result.stderr}`);
  }
  const funcs: { name: string; sig: string }[] = [];
  for (const line of result.stdout.split('\n')) {
    if (!line.startsWith('func ')) continue;
    const nameMatch = /^func ([A-Za-z_][A-Za-z0-9_]*)/.exec(line);
    if (!nameMatch) continue;
    funcs.push({ name: nameMatch[1]!, sig: line });
  }
  return funcs;
}

// ── MDX page generator ────────────────────────────────────────────────────────

function q(s: string): string {
  return JSON.stringify(s);
}

/** Slug a Go function name: lowercase, strip special chars. e.g. "AsType" → "astype" */
function toSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Human-readable title for a Go function. e.g. "strings.Contains". */
function funcTitle(pkg: string, name: string): string {
  return `${pkg}.${name}`;
}

/** Short summary (may be "pending verification"). */
function funcSummary(pkg: string, name: string): string {
  return `\`${pkg}.${name}\` — signature imported from go doc; description is pending verification.`;
}

/** Render the params YAML block for inside <Params>. */
function renderParamYaml(params: GoParam[] | null, unverified: boolean): string {
  if (unverified || params === null) {
    return '  - name: (pending)\n    type: "unverified"\n    required: false\n    description: Signature could not be fully parsed. See the <Signature> block above.';
  }
  if (params.length === 0) {
    return '  - name: (none)\n    type: "—"\n    required: false\n    description: This function takes no arguments.';
  }
  return params
    .map((p) => `  - name: ${p.name}\n    type: ${q(p.type)}\n    required: true\n    description: Pending verification.`)
    .join('\n');
}

/** Render a single MDX reference page for a Go function. */
function renderPage(opts: {
  pkg: string;
  domain: string;
  topicPath: string;
  func: GoFunc;
  date: string;
  goVersion: string;
}): string {
  const { pkg, domain, topicPath, func: f, date, goVersion } = opts;
  const slug = toSlug(f.name);
  const title = funcTitle(pkg, f.name);
  const summary = funcSummary(pkg, f.name).slice(0, 240);
  const entityId = `${domain}/${topicPath}#${f.name}`;
  const pageId = `reference/${domain}/${topicPath}/${slug}`;
  const pkgUrl = `https://pkg.go.dev/${pkg}`;
  const pinned_ref = `go${goVersion}, ${pkg}.${f.name}`;

  const compatRow = f.since
    ? `    - target: go\n      since: "${f.since}"\n      source: "go-stdlib"`
    : '    # since version not found in GOROOT/api files; a human must verify before publishing';

  const front = [
    '---',
    'schema_version: "1.0.0"',
    `id: ${q(pageId)}`,
    'type: reference',
    `title: ${q(title)}`,
    `summary: ${q(summary)}`,
    `slug: ${q(slug)}`,
    `domain: ${domain}`,
    `topic: ${q(topicPath)}`,
    'entities:',
    `  - ${q(entityId)}`,
    'tags: []',
    'difficulty: working',
    'lifecycle: current',
    'status: draft',
    'last_verified: null',
    'verified_against: []',
    'verified_by: null',
    f.unverified ? 'confidence: unverified' : 'confidence: unverified',
    'sources:',
    `  - type: source-code`,
    `    id: "go-stdlib"`,
    `    url: ${q(pkgUrl)}`,
    `    pinned_ref: ${q(pinned_ref)}`,
    `    accessed: ${q(date)}`,
    'compat:',
    '  targets:',
    compatRow,
    'related: []',
    'contributors:',
    '  - handle: "wefik-go-extract"',
    '    role: author',
    `created: ${q(date)}`,
    `updated: ${q(date)}`,
    'authoring:',
    '  ai_assisted: true',
    `  drafted: ${q(date)}`,
    '---',
  ].join('\n');

  const sigText = f.sig.replace(/^func /, `${pkg}.`);
  const paramYaml = renderParamYaml(f.params, f.unverified);
  const returnsType = f.returns ?? 'unverified';

  const verifiedNote = f.unverified
    ? '\n> **Unverified**: the signature could not be fully parsed. Check the raw signature above.\n'
    : '';

  const lead = `\`${pkg}.${f.name}\` — signature and since version are imported from the Go standard library source; description is pending verification by a person.${verifiedNote}`;

  const body = [
    '',
    "import { Signature, Params, Returns, Compat } from '@/components';",
    '',
    lead,
    '',
    '<Signature lang="go">',
    `{\`${f.sig}\`}`,
    '</Signature>',
    '',
    '## Parameters',
    '',
    '<Params>',
    paramYaml,
    '</Params>',
    '',
    '## Return value',
    '',
    `<Returns type="${returnsType}">`,
    'Pending verification.',
    '</Returns>',
    '',
    '## Compatibility',
    '',
    `<Compat entity="${entityId}" />`,
    '',
  ].join('\n');

  return `${front}\n${body}`;
}

// ── Main ──────────────────────────────────────────────────────────────────────

function main(): void {
  const [, , pkg, outDir] = process.argv;
  if (!pkg || !outDir) {
    console.error('Usage: go-extract.ts <package> <output-dir>');
    process.exit(1);
  }

  const goroot = spawnSync('go', ['env', 'GOROOT'], { encoding: 'utf8' }).stdout.trim();
  const goVersion = spawnSync('go', ['env', 'GOVERSION'], { encoding: 'utf8' }).stdout.trim().replace(/^go/, '');
  const date = new Date().toISOString().slice(0, 10);

  console.log(`Extracting ${pkg} with Go ${goVersion} (GOROOT: ${goroot})`);

  const sinceMap = readSinceMap(goroot, pkg);
  console.log(`Since map: ${sinceMap.size} entries`);

  const rawFuncs = getGoFunctions(pkg);
  console.log(`Found ${rawFuncs.length} functions in ${pkg}`);

  // Determine domain/topicPath from package name.
  // e.g. "strings" → domain=languages, topicPath=go/stdlib/strings
  const pkgShort = pkg.includes('/') ? pkg.split('/').pop()! : pkg;
  const domain = 'languages';
  const topicPath = `go/stdlib/${pkgShort}`;

  mkdirSync(outDir, { recursive: true });

  let written = 0;
  let skipped = 0;
  for (const { name, sig } of rawFuncs) {
    const parsed = parseGoSignature(sig);
    const since = sinceMap.get(name) ?? null;

    let params: GoParam[] | null = null;
    let returns: string | null = null;
    let unverified = false;

    if (!parsed) {
      unverified = true;
    } else {
      params = parsed.params;
      returns = parsed.returns;
      if (params === null) unverified = true;
    }

    const func: GoFunc = { name, sig, params, returns, since, unverified };
    const page = renderPage({ pkg: pkgShort, domain, topicPath, func, date, goVersion });
    const slug = toSlug(name);
    const outFile = join(outDir, `${slug}.mdx`);
    writeFileSync(outFile, page, 'utf8');
    console.log(`  wrote ${slug}.mdx (since: ${since ?? 'unknown'}, unverified: ${unverified})`);
    written++;
  }

  console.log(`\nDone: ${written} pages written, ${skipped} skipped to ${outDir}`);
}

main();
