/**
 * Signature extraction from the source of truth, never from recall.
 *
 * Python: CPython's own `inspect.signature`. A C builtin with no Argument Clinic metadata raises, and the
 * entity is returned with `signature: null` and `unverified: true` — the refusal is the correct answer.
 * JavaScript: the declared signatures in the TypeScript `lib.*.d.ts` files on disk (no network, no recall).
 * A member not declared there is likewise returned unverified rather than guessed.
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { globSync, readFileSync } from 'node:fs';
import { jsClassName } from './probe.ts';

export interface SignatureFact {
  name: string;
  /** The parameter list (Python) or the declared member text (JS), verbatim from the source; null when unread. */
  signature: string | null;
  unverified: boolean;
  source: string | null;
}

const PY_SIG = `
import os, json, inspect, importlib
mod = importlib.import_module(os.environ['WEFIK_SIG_MODULE'])
names = json.loads(os.environ['WEFIK_SIG_NAMES'])
out = []
for name in names:
    obj = mod
    ok = True
    for part in name.split('.'):
        if hasattr(obj, part):
            obj = getattr(obj, part)
        else:
            ok = False
            break
    sig = None
    if ok:
        try:
            sig = str(inspect.signature(obj))
        except (ValueError, TypeError):
            sig = None
    out.append({'name': name, 'signature': sig})
print(json.dumps(out))
`;

/** inspect.signature for each stdlib member; null (unverified) where CPython has no signature metadata. */
export function pySignature(module: string, names: string[]): SignatureFact[] {
  const env = { ...process.env, WEFIK_SIG_MODULE: module, WEFIK_SIG_NAMES: JSON.stringify(names) };
  for (const command of ['python3.14', 'python3']) {
    const result = spawnSync(command, ['-I', '-c', PY_SIG], { encoding: 'utf8', timeout: 20_000, env });
    if (result.status === 0 && result.stdout) {
      const raw = JSON.parse(result.stdout) as { name: string; signature: string | null }[];
      return raw.map((r) => ({ name: r.name, signature: r.signature, unverified: r.signature === null, source: r.signature === null ? null : 'cpython' }));
    }
  }
  throw new Error(`no CPython runtime could read signatures for ${module}`);
}

// interfaceName -> memberName -> declaration texts, built once from the TypeScript lib on disk.
let libIndex: Map<string, Map<string, string[]>> | undefined;

function buildLibIndex(): Map<string, Map<string, string[]>> {
  const require = createRequire(import.meta.url);
  const ts = require('typescript') as typeof import('typescript');
  const libDir = dirname(require.resolve('typescript'));
  const index = new Map<string, Map<string, string[]>>();
  for (const file of globSync('lib.es*.d.ts', { cwd: libDir })) {
    const text = readFileSync(join(libDir, file), 'utf8');
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    sf.forEachChild((node) => {
      if (!ts.isInterfaceDeclaration(node)) return;
      const members = index.get(node.name.text) ?? new Map<string, string[]>();
      for (const member of node.members) {
        const key = member.name && ts.isIdentifier(member.name) ? member.name.text : undefined;
        if (!key) continue;
        const list = members.get(key) ?? [];
        list.push(member.getText(sf).replace(/\s+/g, ' ').trim());
        members.set(key, list);
      }
      index.set(node.name.text, members);
    });
  }
  return index;
}

/** The interfaces that carry a member, given the class and whether the member is static or on the prototype. */
function interfacesFor(className: string, name: string): string[] {
  if (name === className) return [];
  if (name.startsWith('prototype.')) return [className, `Readonly${className}`];
  return [`${className}Constructor`];
}

/** The plain member name, or null for computed (Symbol.*) and legacy dunder members a name cannot match. */
function memberNameOf(name: string): string | null {
  const bare = name.replace(/^prototype\./, '');
  return /^Symbol\./.test(bare) || /^__.*__$/.test(bare) ? null : bare;
}

/** Declared JS signatures from the TypeScript lib; null (unverified) where the member is not declared there. */
export function jsSignature(className: string, names: string[]): SignatureFact[] {
  libIndex ??= buildLibIndex();
  return names.map((name) => {
    const member = memberNameOf(name);
    const decl = member ? interfacesFor(className, name).flatMap((iface) => libIndex!.get(iface)?.get(member) ?? [])[0] : undefined;
    return { name, signature: decl ?? null, unverified: !decl, source: decl ? 'typescript-lib' : null };
  });
}

/** All declared overloads for a single JS member (for trying multiple call shapes during example generation). */
export function jsSignatures(className: string, name: string): string[] {
  libIndex ??= buildLibIndex();
  const member = memberNameOf(name);
  if (!member) return [];
  return interfacesFor(className, name).flatMap((iface) => libIndex!.get(iface)?.get(member) ?? []);
}

export interface SignatureUniverse {
  topic: string;
  entities: { name: string; kind?: string }[];
}

/** Extract every entity's signature from the right source for the universe's language. */
export function signaturesForUniverse(universe: SignatureUniverse): { facts: SignatureFact[]; language: 'js' | 'python' | 'other' } {
  const names = universe.entities.map((e) => e.name);
  const parts = universe.topic.split('/');
  const last = parts[parts.length - 1]!;
  if (parts[0] === 'languages' && parts[1] === 'python') return { facts: pySignature(last, names), language: 'python' };
  if (parts[0] === 'languages' && parts[1] === 'javascript') {
    const className = universe.entities.find((e) => e.kind === 'class' || e.kind === 'namespace')?.name ?? jsClassName(last);
    return { facts: jsSignature(className, names), language: 'js' };
  }
  return { facts: [], language: 'other' };
}
