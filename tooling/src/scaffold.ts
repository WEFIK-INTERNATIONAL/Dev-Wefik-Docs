/**
 * `wefik scaffold <language> <module>` — create a whole module's reference pages from nothing, read from the
 * runtime: enumerate its public API, declare the entity universe + the topic, and emit one draft page per
 * entity with a real extracted signature and an executed example (where one survives execution). Facts come
 * from import / execute only. An entity with no machine-readable signature is left as a declared coverage gap
 * (in the universe, with no page), never a guessed page; `wefik publish` later promotes the machine-ready
 * (signature + example) drafts. This is the first stage gen-py-stdlib.ts lacked — it only regenerated pages
 * that already existed; this one makes a module from nothing.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assembleReference, parsePyParams, unionPyParams } from './generate.ts';
import { pyExample } from './probe/example.ts';
import { pySignature } from './probe/signature.ts';

export type Kind = 'function' | 'class' | 'constant';
export interface Entity {
  name: string;
  kind: Kind;
}

/** The CPython release the source URL points at. The running interpreter is a patch of it; stdlib
 *  signatures are stable across patches, and verify:examples catches any that are not. Matches the corpus. */
const CPYTHON_TAG = 'v3.14.0';
const PY_TARGET = 'python@3.14';

export const entitySlug = (name: string): string => name.toLowerCase();

const tranche = (kind: Kind): number => (kind === 'constant' ? 3 : 2);

export interface UniverseSource {
  date: string;
  url: string;
  pinnedRef: string;
  sourceType: string;
}

/** The entity-universe YAML for a module declared from its runtime API. Mirrors taxonomy/universes/*.yaml. */
export function buildUniverse(topic: string, entities: Entity[], src: UniverseSource): string {
  return [
    '# Entity universe declaration. See docs/02-content/08-coverage-map.md',
    '# Scaffolded from the runtime by `wefik scaffold`; tranches proposed by an agent, the owner decides.',
    '',
    'schema_version: "1.0.0"',
    `topic: "${topic}"`,
    'declared_by: "wefik-scaffold"',
    `declared_on: "${src.date}"`,
    '',
    'source:',
    `  type: ${src.sourceType}`,
    '  id: cpython',
    `  url: "${src.url}"`,
    `  pinned_ref: "${src.pinnedRef}"`,
    `  accessed: "${src.date}"`,
    '  note: >',
    "    Every public name in the module's __all__ (or dir() with private and re-exported names removed), read",
    '    from the running interpreter by wefik scaffold.',
    '',
    `universe_size: ${entities.length}`,
    '',
    'entities:',
    ...entities.map((e) => `  - { name: "${e.name}", kind: ${e.kind}, tranche: ${tranche(e.kind)} }`),
    '',
    '# DRAFT TRANCHES (agent-proposed; owner decides): 2 — a function or class; 3 — a constant or value.',
    '',
  ].join('\n');
}

/** Insert `<module>: { name: "<module>" }` under python/stdlib's topics block. Idempotent; keeps the indent. */
export function insertStdlibTopic(topicsYaml: string, module: string): string {
  const lines = topicsYaml.split('\n');
  const stdlib = lines.findIndex((l) => /^\s+stdlib:\s*$/.test(l));
  if (stdlib === -1) throw new Error('python/stdlib block not found in topics.yaml');
  const topicsIdx = lines.findIndex((l, i) => i > stdlib && /^\s+topics:\s*$/.test(l));
  if (topicsIdx === -1) throw new Error('stdlib topics: block not found in topics.yaml');
  const topicsIndent = (lines[topicsIdx]!.match(/^(\s*)/)?.[1] ?? '').length;
  const itemIndent = lines[topicsIdx + 1]?.match(/^(\s*)/)?.[1] ?? '              ';
  let end = topicsIdx + 1;
  while (end < lines.length && (lines[end]!.match(/^(\s*)/)?.[1]?.length ?? 0) > topicsIndent && lines[end]!.trim() !== '') end++;
  for (let i = topicsIdx + 1; i < end; i++) if (new RegExp(`^\\s+${module}:`).test(lines[i]!)) return topicsYaml;
  lines.splice(end, 0, `${itemIndent}${module}: { name: "${module}" }`);
  return lines.join('\n');
}

// Imports the module in the real interpreter and reports its public API. __all__ when defined, else dir()
// with private and re-exported (defined-elsewhere) names dropped. kind from inspect. Never imports anything
// but the named stdlib module.
const PY_ENUM = `
import importlib, inspect, json, os, sys
name = os.environ['WEFIK_SCAFFOLD_MODULE']
try:
    m = importlib.import_module(name)
except BaseException as e:
    sys.stdout.write(json.dumps({'ok': False, 'error': type(e).__name__ + ': ' + str(e)})); sys.exit(0)
names = getattr(m, '__all__', None)
if names is None:
    names = [n for n in dir(m) if not n.startswith('_')]
out = []
for n in names:
    if not isinstance(n, str) or n.startswith('_'):
        continue
    try:
        obj = getattr(m, n)
    except BaseException:
        continue
    om = getattr(obj, '__module__', None)
    if om is not None and om != name:  # re-exported from another module
        continue
    if inspect.isclass(obj):
        kind = 'class'
    elif inspect.isroutine(obj) or callable(obj):
        kind = 'function'
    else:
        kind = 'constant'
    out.append({'name': n, 'kind': kind})
sys.stdout.write(json.dumps({'ok': True, 'entities': out, 'file': getattr(m, '__file__', None)}))
`;

export interface Enumerated {
  ok: boolean;
  error?: string;
  entities?: Entity[];
  file?: string | null;
}

/** Enumerate a Python module's public API from the running interpreter. */
export function enumeratePython(module: string): Enumerated {
  const env = { ...process.env, WEFIK_SCAFFOLD_MODULE: module };
  for (const command of ['python3.14', 'python3']) {
    const result = spawnSync(command, ['-I', '-c', PY_ENUM], { encoding: 'utf8', timeout: 30_000, env });
    if (result.error) continue; // interpreter missing — try the next
    if (result.status === 0 && result.stdout) return JSON.parse(result.stdout) as Enumerated;
    return { ok: false, error: result.stderr?.trim() || `exit ${result.status}` };
  }
  return { ok: false, error: 'no CPython runtime' };
}

export interface ScaffoldResult {
  module: string;
  wrote: number;
  withExample: number;
  gaps: string[];
  skipped?: string;
}

/** Scaffold one Python stdlib module into a universe, a topic entry and a draft page per entity. */
export function scaffoldPython(root: string, module: string, date: string): ScaffoldResult {
  const enumerated = enumeratePython(module);
  if (!enumerated.ok || !enumerated.entities?.length)
    return { module, wrote: 0, withExample: 0, gaps: [], skipped: enumerated.error ?? 'no public API' };

  // The universe topic is domain-prefixed (languages/…), but a page's `topic` field is domain-relative
  // (python/stdlib/…) with `domain: languages` separate — matching the existing functools pages (FM010/FM006).
  const universeTopic = `languages/python/stdlib/${module}`;
  const pageTopic = `python/stdlib/${module}`;
  // A pure-Python module cites its own source file at the pinned tag; a C module (no .py) cites the docs page.
  const pure = typeof enumerated.file === 'string' && enumerated.file.endsWith('.py');
  const url = pure
    ? `https://github.com/python/cpython/blob/${CPYTHON_TAG}/Lib/${module}.py`
    : `https://docs.python.org/3/library/${module}.html`;
  const pinnedRef = pure ? `${CPYTHON_TAG}, Lib/${module}.py` : `${CPYTHON_TAG}, ${module}`;
  const sourceType = pure ? 'source-code' : 'vendor-doc';

  writeFileSync(join(root, `taxonomy/universes/${universeTopic.replace(/\//g, '-')}.yaml`), buildUniverse(universeTopic, enumerated.entities, { date, url, pinnedRef, sourceType }));
  const topicsPath = join(root, 'taxonomy/topics.yaml');
  writeFileSync(topicsPath, insertStdlibTopic(readFileSync(topicsPath, 'utf8'), module));

  const dir = join(root, `content/reference/languages/python/stdlib/${module}`);
  mkdirSync(dir, { recursive: true });
  const sources = [{ type: sourceType, id: 'cpython', url, pinned_ref: pinnedRef, accessed: date }];

  let wrote = 0;
  let withExample = 0;
  const gaps: string[] = [];
  for (const entity of enumerated.entities) {
    const forms = pySignature(module, [entity.name])[0]!.signatures;
    if (!forms.length) { gaps.push(entity.name); continue; } // no machine signature — a declared gap, not a page
    const signature = forms[0]!;
    const example = pyExample(module, entity.name);
    const page = assembleReference({
      domain: 'languages',
      topic: pageTopic,
      slug: entitySlug(entity.name),
      title: `${module}.${entity.name}`,
      entity: `${universeTopic}#${entity.name}`,
      qualified: `${module}.${entity.name}`,
      signature,
      signatures: forms,
      params: forms.length > 1 ? unionPyParams(forms.map(parsePyParams)) : parsePyParams(signature),
      returns: null,
      compatTargets: [],
      sources,
      example: example ? { expression: example.expression, output: example.output, target: PY_TARGET } : null,
      handle: 'wefik-scaffold',
      date,
      lang: 'python',
    });
    if (!page) { gaps.push(entity.name); continue; }
    writeFileSync(join(dir, `${entitySlug(entity.name)}.mdx`), page);
    wrote++;
    if (example) withExample++;
  }
  return { module, wrote, withExample, gaps };
}
