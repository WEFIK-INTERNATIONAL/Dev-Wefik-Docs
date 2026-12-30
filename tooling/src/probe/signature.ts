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
  /** Every form: one entry normally, more for a builtin documented in several call shapes (itertools.islice).
   * `signature` is the first; empty when the source declares none. */
  signatures: string[];
  unverified: boolean;
  source: string | null;
}

// inspect.signature is the primary source. Many C builtins (reduce, islice, deque, …) have no Argument
// Clinic metadata inspect will accept, yet CPython still carries the real signature in __text_signature__
// or in the first __doc__ line(s). Both are read from the running interpreter — imported facts, not recall.
// A non-callable (a sentinel, a constant) and a callable with neither source return no form, never a guess.
const PY_SIG = `
import os, json, inspect, importlib, re

def _normalize(sig):
    # A raw "(...)" param list — clinic ($self/$module), bracket-optional, or with <unrepresentable> — to the
    # grammar parsePyParams reads: drop the clinic self param and the / and * markers, turn an optional
    # (bracketed, or no explicit default) into name=..., keep an explicit default verbatim.
    s = sig.strip()
    if s.startswith('(') and s.endswith(')'):
        s = s[1:-1]
    s = s.replace('<unrepresentable>', '...')
    params = []
    buf = {'t': ''}
    state = {'depth': 0, 'bracket': 0}
    def flush(opt):
        t = buf['t'].strip()
        buf['t'] = ''
        if not t or t in ('/', '*', '...', '[...]') or t.startswith('$'):
            return
        params.append((t, opt))
    for ch in s:
        if ch == '[':
            flush(state['bracket'] > 0)
            state['bracket'] += 1
        elif ch == ']':
            flush(True)
            state['bracket'] = max(0, state['bracket'] - 1)
        elif ch in '(<':
            state['depth'] += 1
            buf['t'] += ch
        elif ch in ')>':
            state['depth'] -= 1
            buf['t'] += ch
        elif ch == ',' and state['depth'] == 0:
            flush(state['bracket'] > 0)
        else:
            buf['t'] += ch
    flush(state['bracket'] > 0)
    out = []
    for text, opt in params:
        out.append(text if '=' in text else (text + '=...' if opt else text))
    return '(' + ', '.join(out) + ')'

def _paren(line):
    i = line.find('(')
    if i < 0:
        return ''
    depth = 0
    for j in range(i, len(line)):
        if line[j] == '(':
            depth += 1
        elif line[j] == ')':
            depth -= 1
            if depth == 0:
                return line[i:j + 1]
    return line[i:]

def _forms(obj, lastname):
    ts = getattr(obj, '__text_signature__', None)
    if ts:
        return [_normalize(ts)]
    if callable(obj):
        forms = []
        for line in (getattr(obj, '__doc__', '') or '').splitlines():
            if re.match(r'^\\s*' + re.escape(lastname) + r'\\s*\\(', line):
                forms.append(_normalize(_paren(line)))
            else:
                break
        return forms
    return []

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
    sigs = []
    if ok:
        try:
            sigs = [str(inspect.signature(obj))]
        except (ValueError, TypeError):
            sigs = _forms(obj, name.split('.')[-1])
    out.append({'name': name, 'signatures': sigs})
print(json.dumps(out))
`;

/** inspect.signature for each stdlib member; null (unverified) where CPython has no signature metadata. */
export function pySignature(module: string, names: string[]): SignatureFact[] {
  const env = { ...process.env, WEFIK_SIG_MODULE: module, WEFIK_SIG_NAMES: JSON.stringify(names) };
  for (const command of ['python3.14', 'python3']) {
    const result = spawnSync(command, ['-I', '-c', PY_SIG], { encoding: 'utf8', timeout: 20_000, env });
    if (result.status === 0 && result.stdout) {
      const raw = JSON.parse(result.stdout) as { name: string; signatures: string[] }[];
      return raw.map((r) => {
        const signatures = r.signatures ?? [];
        const signature = signatures[0] ?? null;
        return { name: r.name, signature, signatures, unverified: signatures.length === 0, source: signatures.length ? 'cpython' : null };
      });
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
    return { name, signature: decl ?? null, signatures: decl ? [decl] : [], unverified: !decl, source: decl ? 'typescript-lib' : null };
  });
}

/** All declared overloads for a single JS member (for trying multiple call shapes during example generation). */
export function jsSignatures(className: string, name: string): string[] {
  libIndex ??= buildLibIndex();
  const member = memberNameOf(name);
  if (!member) return [];
  return interfacesFor(className, name).flatMap((iface) => libIndex!.get(iface)?.get(member) ?? []);
}

const GO_FUNC_RE = /^func\s+([A-Za-z0-9_]+)\s*\(/;

/** Go signatures from `go doc <pkg> <name>`: the whole `func …` line, verbatim from the toolchain (Mode A,
 * never recall); null (unverified) for a symbol go doc does not know. The 152 Go stdlib entities are all plain
 * functions, so one `go doc` per name reads the full signature on one line. */
export function goSignature(pkg: string, names: string[]): SignatureFact[] {
  return names.map((name) => {
    const result = spawnSync('go', ['doc', pkg, name], { encoding: 'utf8', timeout: 20_000 });
    let signature: string | null = null;
    if (result.status === 0 && result.stdout) {
      for (const raw of result.stdout.split('\n')) {
        const line = raw.trim();
        const m = GO_FUNC_RE.exec(line);
        if (m && m[1] === name) { signature = line; break; }
      }
    }
    return { name, signature, signatures: signature ? [signature] : [], unverified: signature === null, source: signature ? 'go-stdlib' : null };
  });
}

export interface SignatureUniverse {
  topic: string;
  entities: { name: string; kind?: string }[];
}

/** Extract every entity's signature from the right source for the universe's language. */
export function signaturesForUniverse(universe: SignatureUniverse): { facts: SignatureFact[]; language: 'js' | 'python' | 'go' | 'other' } {
  const names = universe.entities.map((e) => e.name);
  const parts = universe.topic.split('/');
  const last = parts[parts.length - 1]!;
  if (parts[0] === 'languages' && parts[1] === 'python') return { facts: pySignature(last, names), language: 'python' };
  if (parts[0] === 'languages' && parts[1] === 'go') return { facts: goSignature(last, names), language: 'go' };
  if (parts[0] === 'languages' && parts[1] === 'javascript') {
    const className = universe.entities.find((e) => e.kind === 'class' || e.kind === 'namespace')?.name ?? jsClassName(last);
    return { facts: jsSignature(className, names), language: 'js' };
  }
  return { facts: [], language: 'other' };
}
