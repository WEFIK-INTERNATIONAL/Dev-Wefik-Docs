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
  compatTargets: CompatRow[];
  sources: { type: string; id: string; url: string; pinned_ref: string; accessed: string }[];
  example?: { expression: string; output: string; target: string } | null;
  handle: string;
  date: string;
  lang?: string;
}

const q = (s: string): string => JSON.stringify(s);

/** A valid draft reference page, or null when there is no signature to show (signature is required). */
export function assembleReference(spec: GenSpec): string | null {
  if (!spec.signature) return null;
  const lang = spec.lang ?? 'js';
  const parsed = parseJsSignature(spec.signature);
  // A JS member whose declaration is not a callable signature (a value property) is skipped, not garbled.
  if (lang === 'js' && !parsed) return null;
  const sigText = `${spec.qualified}${spec.signature.replace(/^[A-Za-z0-9_$]+/, '').replace(/;\s*$/, '')}`;
  const params = parsed?.params ?? [];
  const paramYaml = params.length
    ? params.map((p) => `  - name: ${p.name}\n    type: ${q(p.type)}\n    required: ${!p.optional}\n    description: Pending verification.`).join('\n')
    : '  - name: (none)\n    type: "—"\n    required: false\n    description: This method takes no arguments.';
  const sourcesYaml = spec.sources
    .map((s) => `  - type: ${s.type}\n    id: ${q(s.id)}\n    url: ${q(s.url)}\n    pinned_ref: ${q(s.pinned_ref)}\n    accessed: "${s.accessed}"`)
    .join('\n');
  const compat = spec.compatTargets.length ? renderCompatBlock(spec.compatTargets).replace(/\n$/, '') : 'compat:\n  targets: []';
  const example = spec.example
    ? `\n## Examples\n\n<Example verify="run" target="${spec.example.target}" title="Verified by execution">\n\`\`\`${lang}\nconsole.log(${spec.example.expression});\n\`\`\`\n\n\`\`\`\n${spec.example.output}\n\`\`\`\n</Example>\n`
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
    params: parsed?.params.map((p) => ({ name: p.name, optional: p.optional })),
    returns: parsed?.returns ?? null,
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
    `<Returns type="${parsed?.returns ?? 'unverified'}">`,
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
