/**
 * The runtime prober: structural facts come from executing the runtime, not from recall.
 *
 * For a universe of declared entities it asks the real runtime — Node for JavaScript builtins,
 * CPython for the standard library — whether each one exists and, for callables, its arity. A
 * declared entity the runtime does not have is a hard error: the page would describe something that
 * is not there. Nothing here can invent a fact; it can only report what the runtime reflects.
 */
import { spawnSync } from 'node:child_process';
import type { Finding } from '../validate/rules.ts';

export interface ProbeFact {
  name: string;
  exists: boolean;
  arity?: number | null;
  kind?: string | null;
}

/** Resolve each name against a global builtin by reflection and report existence + arity. */
const JS_PROBE = `
const className = process.env.WEFIK_PROBE_CLASS;
const cls = globalThis[className];
const names = JSON.parse(process.env.WEFIK_PROBE_NAMES);
const facts = names.map((name) => {
  if (name === className) {
    return { name, exists: cls !== undefined, arity: typeof cls === 'function' ? cls.length : null, kind: typeof cls };
  }
  let target = cls;
  let path = name;
  if (path.startsWith('prototype.')) { target = cls == null ? undefined : cls.prototype; path = path.slice('prototype.'.length); }
  const sym = /^Symbol\\.(.+)$/.exec(path);
  let value;
  try { value = target == null ? undefined : (sym ? target[Symbol[sym[1]]] : target[path]); } catch { value = undefined; }
  return { name, exists: value !== undefined, arity: typeof value === 'function' ? value.length : null, kind: typeof value };
});
process.stdout.write(JSON.stringify(facts));
`;

const PY_PROBE = `
import os, json, inspect, importlib
mod = importlib.import_module(os.environ['WEFIK_PROBE_MODULE'])
names = json.loads(os.environ['WEFIK_PROBE_NAMES'])
facts = []
for name in names:
    obj = mod
    ok = True
    for part in name.split('.'):
        if hasattr(obj, part):
            obj = getattr(obj, part)
        else:
            ok = False
            break
    arity = None
    if ok:
        try:
            arity = len(inspect.signature(obj).parameters)
        except (TypeError, ValueError):
            arity = None
    facts.append({'name': name, 'exists': ok, 'arity': arity, 'kind': type(obj).__name__ if ok else None})
print(json.dumps(facts))
`;

function run(command: string, args: string[], env: Record<string, string | undefined>): ProbeFact[] | undefined {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 20_000, env: { ...process.env, ...env } });
  if (result.status !== 0 || !result.stdout) return undefined;
  try {
    return JSON.parse(result.stdout) as ProbeFact[];
  } catch {
    return undefined;
  }
}

/** Probe a JavaScript global builtin (e.g. "Array", "Object") in Node. */
export function runJsProbe(className: string, names: string[]): ProbeFact[] {
  const facts = run('node', ['-e', JS_PROBE], { WEFIK_PROBE_CLASS: className, WEFIK_PROBE_NAMES: JSON.stringify(names) });
  if (!facts) throw new Error(`the Node probe for ${className} produced no output`);
  return facts;
}

/** Probe a Python standard-library module (e.g. "functools") in CPython. */
export function runPyProbe(module: string, names: string[]): ProbeFact[] {
  const env = { WEFIK_PROBE_MODULE: module, WEFIK_PROBE_NAMES: JSON.stringify(names) };
  for (const command of ['python3.14', 'python3']) {
    const facts = run(command, ['-I', '-c', PY_PROBE], env);
    if (facts) return facts;
  }
  throw new Error(`no CPython runtime could probe ${module}`);
}

/** A hard error for every declared entity the runtime does not actually have. */
export function existenceFindings(file: string, declared: string[], facts: ProbeFact[]): Finding[] {
  const have = new Map(facts.map((f) => [f.name, f]));
  return declared
    .filter((name) => !have.get(name)?.exists)
    .map((name) => ({ code: 'PR001', level: 'error' as const, file, message: `declared entity "${name}" does not exist in the runtime` }));
}

export interface UniverseEntity { name: string; kind?: string; tranche?: number; }
export interface Universe { topic: string; entities: UniverseEntity[]; }

// Builtins whose global name is not a plain capitalisation of the topic segment.
const BUILTIN_CASE: Record<string, string> = {
  regexp: 'RegExp', json: 'JSON', dataview: 'DataView', arraybuffer: 'ArrayBuffer',
  sharedarraybuffer: 'SharedArrayBuffer', weakmap: 'WeakMap', weakset: 'WeakSet', weakref: 'WeakRef',
  bigint: 'BigInt', finalizationregistry: 'FinalizationRegistry',
};
/** The real global name for a JS builtin topic segment (global/BCD casing). */
export const jsClassName = (segment: string): string => BUILTIN_CASE[segment] ?? segment.charAt(0).toUpperCase() + segment.slice(1);

/** Probe one universe against its runtime, returning the facts and any non-existent declarations. */
export function probeUniverse(universe: Universe): { facts: ProbeFact[]; findings: Finding[]; language: 'js' | 'python' | 'other' } {
  const names = universe.entities.map((e) => e.name);
  const parts = universe.topic.split('/');
  const last = parts[parts.length - 1]!;
  if (parts[0] === 'languages' && parts[1] === 'javascript') {
    const className = universe.entities.find((e) => e.kind === 'class' || e.kind === 'namespace')?.name ?? jsClassName(last);
    const facts = runJsProbe(className, names);
    return { facts, findings: existenceFindings(universe.topic, names, facts), language: 'js' };
  }
  if (parts[0] === 'languages' && parts[1] === 'python') {
    const facts = runPyProbe(last, names);
    return { facts, findings: existenceFindings(universe.topic, names, facts), language: 'python' };
  }
  return { facts: [], findings: [], language: 'other' };
}
