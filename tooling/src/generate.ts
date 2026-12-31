/**
 * Assembles a draft reference page from facts only.
 *
 * The signature comes from the lib/inspect extractor, the compat from the BCD import, and the example —
 * if any — from execution. Everything else is honest "pending" prose, because the page is an unverified
 * draft. The generator never invents: it returns null for an entity with no extractable signature (a
 * hard-required block), and it writes an example only when one was actually executed.
 */
import { renderCompatBlock, type CompatRow } from './compat/bcd.ts';
import { proseFrom, renderProse } from './prose.ts';

export interface JsParam {
  name: string;
  type: string;
  optional: boolean;
}

/** Split a type/param list on top-level commas, respecting (), <> and [] nesting. */
function splitTop(source: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < source.length; i++) {
    const c = source[i]!;
    if (c === '(' || c === '<' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === '>') { if (source[i - 1] !== '=') depth--; } // the `>` in a `=>` arrow is not a generic close
    else if (c === ',' && depth === 0) {
      out.push(source.slice(start, i));
      start = i + 1;
    }
  }
  out.push(source.slice(start));
  return out;
}

/** Read parameter names, optionality and the return type out of a TypeScript lib member declaration. */
export function parseJsSignature(text: string): { params: JsParam[]; returns: string } | null {
  const match = /^[A-Za-z0-9_$]+\s*(?:<[^>]*>)?\s*\(([\s\S]*)\)\s*:\s*([^;]+);?\s*$/.exec(text.trim());
  if (!match) return null;
  const params = splitTop(match[1]!)
    .map((raw): JsParam | null => {
      const p = /^(\.\.\.)?([A-Za-z0-9_$]+)(\?)?\s*:\s*([\s\S]+)$/.exec(raw.trim());
      return p ? { name: (p[1] ?? '') + p[2]!, optional: !!p[3], type: p[4]!.trim() } : null;
    })
    .filter((p): p is JsParam => p !== null);
  return { params, returns: match[2]!.trim() };
}

export interface GenSpec {
  domain: string;
  topic: string;
  slug: string;
  title: string;
  entity: string;
  qualified: string;
  signature: string | null;
  /** Every overload declaration to render in <Signature> (default: just [signature]). */
  signatures?: string[];
  /** Pre-computed params — overload-unioned, or parsed by the caller for a non-JS language. When set, the
   * signature is not parsed here (so a Python or multi-overload member is documented correctly). */
  params?: JsParam[];
  /** Pre-computed return type, used with `params`. */
  returns?: string | null;
  compatTargets: CompatRow[];
  sources: { type: string; id: string; url: string; pinned_ref: string; accessed: string }[];
  example?: { expression: string; output: string; target: string } | null;
  handle: string;
  date: string;
  lang?: string;
}

const q = (s: string): string => JSON.stringify(s);

/**
 * Merge the params across a member's overloads: one present in every overload and never optional stays
 * required; one absent from an overload, or optional in any, becomes optional. The return type is the
 * first overload's — enough for a pending-verification draft, and it keeps the signature-match check honest.
 */
export function unionOverloads(signatures: string[]): { params: JsParam[]; returns: string | null } {
  const parsed = signatures.map(parseJsSignature).filter((p): p is { params: JsParam[]; returns: string } => p !== null);
  const order: string[] = [];
  const byName = new Map<string, JsParam>();
  const seen = new Map<string, number>();
  for (const p of parsed) {
    for (const param of p.params) {
      if (!byName.has(param.name)) { byName.set(param.name, { ...param }); order.push(param.name); }
      seen.set(param.name, (seen.get(param.name) ?? 0) + 1);
      if (param.optional) byName.get(param.name)!.optional = true;
    }
  }
  const params = order.map((name) => {
    const p = byName.get(name)!;
    return { ...p, optional: p.optional || (seen.get(name) ?? 0) < parsed.length };
  });
  return { params, returns: parsed[0]?.returns ?? null };
}

/**
 * Union already-parsed Python overload forms (a C builtin documented in more than one call shape, e.g.
 * itertools.islice). Same rule as unionOverloads — present in every form and never optional stays required,
 * otherwise optional — but it takes pre-parsed params (Python forms are parsed by parsePyParams, not the JS
 * grammar) and orders by the fullest form so the table reads in natural positional order.
 */
export function unionPyParams(forms: JsParam[][]): JsParam[] {
  const order: string[] = [];
  const longest = forms.reduce((a, b) => (b.length > a.length ? b : a), forms[0] ?? []);
  for (const p of longest) if (!order.includes(p.name)) order.push(p.name);
  for (const form of forms) for (const p of form) if (!order.includes(p.name)) order.push(p.name);
  const byName = new Map<string, JsParam>();
  const seen = new Map<string, number>();
  for (const form of forms)
    for (const p of form) {
      if (!byName.has(p.name)) byName.set(p.name, { ...p });
      seen.set(p.name, (seen.get(p.name) ?? 0) + 1);
      if (p.optional) byName.get(p.name)!.optional = true;
    }
  return order.map((name) => {
    const p = byName.get(name)!;
    return { ...p, optional: p.optional || (seen.get(name) ?? 0) < forms.length };
  });
}

/**
 * Parse a CPython `inspect.signature` string — "(a, b=1, /, *args, c, **kw)" — into documented params.
 * A default, or a `*`/`**` varargs prefix, makes a param optional; the `/` and bare `*` markers are dropped.
 * A type is taken from an annotation when present, else "unverified": CPython stdlib rarely annotates, and a
 * guessed type would be a fabricated fact (CLAUDE.md §6).
 */
export function parsePyParams(signature: string): JsParam[] {
  const inner = signature.replace(/^\(/, '').replace(/\)$/, '').trim();
  if (!inner) return [];
  const out: JsParam[] = [];
  for (const raw of splitTop(inner)) {
    const p = raw.trim();
    if (!p || p === '/' || p === '*') continue;
    const m = /^(\*{0,2}[A-Za-z_][A-Za-z0-9_]*)(?:\s*:\s*([^=]+?))?(\s*=\s*[\s\S]+)?$/.exec(p);
    if (!m) continue;
    out.push({ name: m[1]!, type: m[2]?.trim() || 'unverified', optional: m[1]!.startsWith('*') || m[3] !== undefined });
  }
  return out;
}

/** A valid draft reference page, or null when there is no signature to show (signature is required). */
export function assembleReference(spec: GenSpec): string | null {
  if (!spec.signature) return null;
  const lang = spec.lang ?? 'js';
  // Params/returns are either pre-computed by the caller (overload-unioned, or parsed for another language)
  // or parsed here from the single JS declaration.
  let params = spec.params;
  let returns = spec.returns ?? null;
  if (params === undefined) {
    const parsed = parseJsSignature(spec.signature);
    // A JS member whose declaration is not a callable signature (a value property) is skipped, not garbled.
    if (lang === 'js' && !parsed) return null;
    params = parsed?.params ?? [];
    returns = parsed?.returns ?? null;
  }
  const strip = (s: string) => `${spec.qualified}${s.replace(/^[A-Za-z0-9_$]+/, '').replace(/;\s*$/, '')}`;
  const sigText = (spec.signatures ?? [spec.signature]).map(strip).join('\n');
  const paramYaml = params.length
    // Quote a name that is not a plain identifier (Python *args / **kwargs), or YAML reads the leading * as an alias.
    ? params.map((p) => `  - name: ${/^[A-Za-z_]/.test(p.name) ? p.name : q(p.name)}\n    type: ${q(p.type)}\n    required: ${!p.optional}\n    description: Pending verification.`).join('\n')
    : '  - name: (none)\n    type: "—"\n    required: false\n    description: This method takes no arguments.';
  const sourcesYaml = spec.sources
    .map((s) => `  - type: ${s.type}\n    id: ${q(s.id)}\n    url: ${q(s.url)}\n    pinned_ref: ${q(s.pinned_ref)}\n    accessed: "${s.accessed}"`)
    .join('\n');
  const compat = spec.compatTargets.length ? renderCompatBlock(spec.compatTargets).replace(/\n$/, '') : 'compat:\n  targets: []';
  // Python records repr(expr), so re-print the repr to match; JS records console.log output. The code block
  // must run standalone in verify:examples, so a Python example imports its module first.
  const exampleCode =
    lang === 'python'
      ? `import ${spec.qualified.split('.')[0]}\nprint(repr(${spec.example?.expression}))`
      : `console.log(${spec.example?.expression});`;
  const example = spec.example
    ? `\n## Examples\n\n<Example verify="run" target="${spec.example.target}" title="Verified by execution">\n\`\`\`${lang}\n${exampleCode}\n\`\`\`\n\n\`\`\`\n${spec.example.output}\n\`\`\`\n</Example>\n`
    : '';

  const front = [
    '---',
    'schema_version: "1.0.0"',
    `id: "reference/${spec.domain}/${spec.topic}/${spec.slug}"`,
    'type: reference',
    `title: ${q(spec.title)}`,
    `summary: ${q(`\`${spec.qualified}\` — signature and compatibility are imported from source; a verified description is pending.`)}`,
    `slug: "${spec.slug}"`,
    `domain: ${spec.domain}`,
    `topic: "${spec.topic}"`,
    'entities:',
    `  - "${spec.entity}"`,
    'tags: []',
    'difficulty: working',
    'lifecycle: current',
    'status: draft',
    'last_verified: null',
    'verified_against: []',
    'verified_by: null',
    'confidence: unverified',
    'sources:',
    sourcesYaml,
    compat,
    'related: []',
    'contributors:',
    `  - handle: "${spec.handle}"`,
    '    role: author',
    `created: "${spec.date}"`,
    `updated: "${spec.date}"`,
    'authoring:',
    '  ai_assisted: true',
    `  drafted: "${spec.date}"`,
    '---',
  ].join('\n');

  const observed = renderProse(proseFrom({
    params: params.map((p) => ({ name: p.name, optional: p.optional })),
    returns,
    examples: spec.example ? [{ expression: spec.example.expression, output: spec.example.output }] : [],
  }));
  const lead = `${observed} This description is derived from the signature${spec.example ? ' and an executed example' : ''}, and is not yet verified by a person.`;

  const body = [
    '',
    "import { Signature, Params, Returns, Compat, Example } from '@/components';",
    '',
    lead,
    '',
    `<Signature lang="${lang}">`,
    `{\`${sigText}\`}`,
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
    `<Returns type="${returns ?? 'unverified'}">`,
    'Pending verification.',
    '</Returns>',
    example,
    '## Compatibility',
    '',
    `<Compat entity="${spec.entity}" />`,
    '',
  ].join('\n');

  return `${front}\n${body}`;
}
