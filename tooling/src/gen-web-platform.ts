/**
 * Web-platform reference page generator.
 *
 * Sources:
 *   - Signatures: lib.dom.d.ts (TypeScript lib, via the TS compiler API — no network, no recall)
 *   - Compat: @mdn/browser-compat-data api.* tree (CC0, Mode C)
 *
 * Hard rules:
 *   - Never invent a signature. If a member has no declaration in lib.dom.d.ts, it is marked
 *     unverified and no page is generated.
 *   - Never invent compat rows. Only BCD data drives compat; non-committal BCD entries are
 *     skipped (reported, never fabricated).
 *   - Only callable members (methods, statics) generate pages via assembleReference.
 *     Property-only declarations are recorded in the universe YAML but not generated here — they
 *     need a property-page template that does not yet exist.
 *
 * Re-run to regenerate (from workspace root or worktree root with the pnpm store in NODE_PATH):
 *   node --import tsx tooling/src/gen-web-platform.ts
 *
 * From a worktree that has no local node_modules (i.e. pnpm install not yet run there):
 *   NODE_PATH=<workspace>/node_modules:<workspace>/tooling/node_modules \
 *     node --import tsx tooling/src/gen-web-platform.ts
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { assembleReference, type GenSpec } from './generate.ts';
import { supportToTargets, type CompatRow } from './compat/bcd.ts';
import { isValidVersion } from './compat/versions.ts';

// ── TypeScript lib index ────────────────────────────────────────────────

type MemberMap = Map<string, string>; // memberName → first declaration text

/** Build an index of DOM interface members and declare-var static members, lazily. */
function buildDomIndex(): { interfaces: Map<string, MemberMap>; statics: Map<string, MemberMap>; fns: Map<string, string> } {
  const require = createRequire(import.meta.url);
  const ts = require('typescript') as typeof import('typescript');
  const libDir = dirname(require.resolve('typescript'));

  const text = readFileSync(join(libDir, 'lib.dom.d.ts'), 'utf8');
  const sf = ts.createSourceFile('lib.dom.d.ts', text, ts.ScriptTarget.Latest, true);

  const interfaces = new Map<string, MemberMap>();
  const statics = new Map<string, MemberMap>();
  const fns = new Map<string, string>();

  sf.forEachChild((node) => {
    // Interface declarations → instance members
    if (ts.isInterfaceDeclaration(node)) {
      const iface = node.name.text;
      const members = interfaces.get(iface) ?? new Map<string, string>();
      for (const member of node.members) {
        if (!member.name || !ts.isIdentifier(member.name)) continue;
        const key = member.name.text;
        if (!members.has(key)) members.set(key, member.getText(sf).replace(/\s+/g, ' ').trim());
      }
      interfaces.set(iface, members);
      return;
    }
    // Variable statements: declare var Name: { ... }  →  static members
    if (ts.isVariableStatement(node)) {
      for (const decl of node.declarationList.declarations) {
        if (!ts.isIdentifier(decl.name) || !decl.type || !ts.isTypeLiteralNode(decl.type)) continue;
        const name = decl.name.text;
        const members = statics.get(name) ?? new Map<string, string>();
        for (const member of decl.type.members) {
          if (!member.name || !ts.isIdentifier(member.name)) continue;
          const key = member.name.text;
          if (key === 'prototype') continue; // skip the prototype property itself
          if (!members.has(key)) members.set(key, member.getText(sf).replace(/\s+/g, ' ').trim());
        }
        statics.set(name, members);
      }
      return;
    }
    // Function declarations: declare function fetch(...)  →  global functions
    if (ts.isFunctionDeclaration(node) && node.name) {
      const name = node.name.text;
      if (!fns.has(name)) fns.set(name, node.getText(sf).replace(/^declare function /, '').replace(/;\s*$/, '').replace(/\s+/g, ' ').trim());
    }
  });

  return { interfaces, statics, fns };
}

let domIndex: ReturnType<typeof buildDomIndex> | undefined;
function getDomIndex(): ReturnType<typeof buildDomIndex> {
  domIndex ??= buildDomIndex();
  return domIndex;
}

/** Look up the declaration text for a DOM member.
 *
 * entityName conventions (mirror JS builtins):
 *   - "prototype.append"  → instance member of className interface
 *   - "append"            → static member of declare var className
 *   - "ClassName"         → constructor (skipped — no callable sig in this form)
 *   - "fetch"             → global function (className === "")
 */
function domSignature(className: string, entityName: string): { text: string | null; kind: 'instance' | 'static' | 'global' | 'constructor' } {
  const { interfaces, statics, fns } = getDomIndex();

  if (!className) {
    // Global function
    const text = fns.get(entityName) ?? null;
    return { text, kind: 'global' };
  }
  if (entityName === className) {
    // Constructor — not generating pages for now
    return { text: null, kind: 'constructor' };
  }
  if (entityName.startsWith('prototype.')) {
    const member = entityName.slice('prototype.'.length);
    const text = interfaces.get(className)?.get(member) ?? null;
    return { text, kind: 'instance' };
  }
  // Static member
  const text = statics.get(className)?.get(entityName) ?? null;
  return { text, kind: 'static' };
}

// ── BCD compat lookup ────────────────────────────────────────────────────

type BcdAny = Record<string, unknown>;

function getBcd(): { api: BcdAny } {
  const require = createRequire(import.meta.url);
  return require('@mdn/browser-compat-data') as { api: BcdAny };
}

const TARGETS_BY_ID: Record<string, { version_scheme: string; order?: string[] }> = {
  node:    { version_scheme: 'semver' },
  deno:    { version_scheme: 'semver' },
  bun:     { version_scheme: 'semver' },
  chrome:  { version_scheme: 'numeric-dotted' },
  firefox: { version_scheme: 'numeric-dotted' },
  safari:  { version_scheme: 'numeric-dotted' },
  edge:    { version_scheme: 'numeric-dotted' },
  ie:      { version_scheme: 'numeric-dotted' },
};

function bcdCompat(className: string, entityName: string): CompatRow[] {
  const bcd = getBcd();
  const api = bcd.api as BcdAny;

  let node: BcdAny | undefined;

  if (!className) {
    // Global: api.fetch
    node = api[entityName] as BcdAny | undefined;
  } else if (entityName === className) {
    // Class itself
    node = api[className] as BcdAny | undefined;
  } else if (entityName.startsWith('prototype.')) {
    const member = entityName.slice('prototype.'.length);
    node = ((api[className] as BcdAny | undefined)?.[member]) as BcdAny | undefined;
  } else {
    // Static: BCD uses _static suffix
    node = ((api[className] as BcdAny | undefined)?.[`${entityName}_static`]) as BcdAny | undefined;
  }

  const support = (node?.__compat as BcdAny | undefined)?.support as Record<string, unknown> | undefined;
  if (!support) return [];

  const isValid = (target: string, version: string): boolean => {
    const def = TARGETS_BY_ID[target];
    if (!def) return false;
    return isValidVersion({ id: target, name: target, category: 'browser', ...def } as Parameters<typeof isValidVersion>[0], version);
  };

  const { rows } = supportToTargets(support as Parameters<typeof supportToTargets>[0], isValid);
  return rows;
}

// ── Page spec builder ────────────────────────────────────────────────────

function slugFor(entityName: string): string {
  if (entityName.startsWith('prototype.')) return entityName.slice('prototype.'.length).toLowerCase();
  return entityName.toLowerCase();
}

function titleFor(qualified: string, kind: string): string {
  if (kind === 'static') return `${qualified}() — static`;
  if (kind === 'global') return `${qualified}()`;
  return `${qualified}()`;
}

/** Build a GenSpec for one entity, or return null if the entity is not generatable. */
function buildSpec(opts: {
  domain: string;
  topic: string;
  className: string;      // e.g. "EventTarget", "" for globals
  entityName: string;     // e.g. "prototype.addEventListener", "canParse", "fetch"
  specUrl: string;
  pinnedRef: string;
  specId: string;
  date: string;
}): GenSpec | null {
  const { domain, topic, className, entityName, date } = opts;

  const { text, kind } = domSignature(className, entityName);
  if (!text) return null;                                 // no declaration → skip
  if (kind === 'constructor') return null;                // constructors need a different template

  const compatRows = bcdCompat(className, entityName);

  const slug = slugFor(entityName);
  // Display name: className.memberName (without the internal 'prototype.' marker)
  const displayQualified = className
    ? (entityName.startsWith('prototype.')
        ? `${className}.prototype.${entityName.slice('prototype.'.length)}`
        : `${className}.${entityName}`)
    : entityName;

  const entityId = `${domain}/${topic}#${entityName}`;

  return {
    domain,
    topic,
    slug,
    title: titleFor(displayQualified, kind),
    entity: entityId,
    qualified: displayQualified,
    signature: text,
    compatTargets: compatRows,
    sources: [
      {
        type: 'spec',
        id: opts.specId,
        url: opts.specUrl,
        pinned_ref: opts.pinnedRef,
        accessed: date,
      },
    ],
    example: null,
    handle: 'wefik-generator',
    date,
    lang: 'js',
  };
}

// ── Universe definitions ─────────────────────────────────────────────────

interface EntityDef {
  name: string;
  kind: 'method' | 'static-method' | 'property' | 'class' | 'function';
  tranche: 1 | 2 | 3;
}

interface UniverseDef {
  domain: string;
  topic: string;
  className: string;    // empty string for globals
  specId: string;
  specUrl: string;
  pinnedRef: string;
  entities: EntityDef[];
}

const UNIVERSES: UniverseDef[] = [
  {
    domain: 'web-platform',
    topic: 'dom/event-target',
    className: 'EventTarget',
    specId: 'whatwg',
    specUrl: 'https://dom.spec.whatwg.org/#interface-eventtarget',
    pinnedRef: 'WHATWG DOM Living Standard, §2.9 (EventTarget)',
    entities: [
      { name: 'EventTarget',               kind: 'class',         tranche: 1 },
      { name: 'prototype.addEventListener',    kind: 'method',        tranche: 1 },
      { name: 'prototype.removeEventListener', kind: 'method',        tranche: 1 },
      { name: 'prototype.dispatchEvent',       kind: 'method',        tranche: 1 },
    ],
  },
  {
    domain: 'web-platform',
    topic: 'fetch/headers',
    className: 'Headers',
    specId: 'whatwg',
    specUrl: 'https://fetch.spec.whatwg.org/#headers-class',
    pinnedRef: 'WHATWG Fetch Living Standard, §2.2 (Headers class)',
    entities: [
      { name: 'Headers',                    kind: 'class',         tranche: 1 },
      { name: 'prototype.append',           kind: 'method',        tranche: 1 },
      { name: 'prototype.delete',           kind: 'method',        tranche: 1 },
      { name: 'prototype.get',              kind: 'method',        tranche: 1 },
      { name: 'prototype.has',              kind: 'method',        tranche: 1 },
      { name: 'prototype.set',              kind: 'method',        tranche: 1 },
      { name: 'prototype.getSetCookie',     kind: 'method',        tranche: 2 },
      { name: 'prototype.forEach',          kind: 'method',        tranche: 2 },
      { name: 'prototype.entries',          kind: 'method',        tranche: 2 },
      { name: 'prototype.keys',             kind: 'method',        tranche: 2 },
      { name: 'prototype.values',           kind: 'method',        tranche: 2 },
    ],
  },
  {
    domain: 'web-platform',
    topic: 'fetch/global',
    className: '',    // global function
    specId: 'whatwg',
    specUrl: 'https://fetch.spec.whatwg.org/#fetch-method',
    pinnedRef: 'WHATWG Fetch Living Standard, §5.5 (fetch() method)',
    entities: [
      { name: 'fetch', kind: 'function', tranche: 1 },
    ],
  },
  {
    domain: 'web-platform',
    topic: 'url/url',
    className: 'URL',
    specId: 'whatwg',
    specUrl: 'https://url.spec.whatwg.org/#url-class',
    pinnedRef: 'WHATWG URL Living Standard, §6.1 (URL class)',
    entities: [
      { name: 'URL',              kind: 'class',         tranche: 1 },
      { name: 'prototype.toString',    kind: 'method',        tranche: 1 },
      { name: 'prototype.toJSON',      kind: 'method',        tranche: 2 },
      { name: 'canParse',         kind: 'static-method', tranche: 1 },
      { name: 'createObjectURL',  kind: 'static-method', tranche: 2 },
      { name: 'parse',            kind: 'static-method', tranche: 1 },
      { name: 'revokeObjectURL',  kind: 'static-method', tranche: 2 },
      // Properties (not generated as pages — no callable sig)
      { name: 'prototype.href',       kind: 'property',      tranche: 1 },
      { name: 'prototype.origin',     kind: 'property',      tranche: 1 },
      { name: 'prototype.protocol',   kind: 'property',      tranche: 1 },
      { name: 'prototype.hostname',   kind: 'property',      tranche: 1 },
      { name: 'prototype.port',       kind: 'property',      tranche: 1 },
      { name: 'prototype.pathname',   kind: 'property',      tranche: 1 },
      { name: 'prototype.search',     kind: 'property',      tranche: 1 },
      { name: 'prototype.hash',       kind: 'property',      tranche: 1 },
      { name: 'prototype.host',       kind: 'property',      tranche: 1 },
      { name: 'prototype.username',   kind: 'property',      tranche: 2 },
      { name: 'prototype.password',   kind: 'property',      tranche: 2 },
      { name: 'prototype.searchParams', kind: 'property',    tranche: 1 },
    ],
  },
  {
    domain: 'web-platform',
    topic: 'abort/abort-controller',
    className: 'AbortController',
    specId: 'whatwg',
    specUrl: 'https://dom.spec.whatwg.org/#interface-abortcontroller',
    pinnedRef: 'WHATWG DOM Living Standard, §3.5 (AbortController)',
    entities: [
      { name: 'AbortController',           kind: 'class',   tranche: 1 },
      { name: 'prototype.abort',           kind: 'method',  tranche: 1 },
      // Properties (not generated as pages — no callable sig)
      { name: 'prototype.signal',          kind: 'property', tranche: 1 },
    ],
  },
  {
    domain: 'web-platform',
    topic: 'abort/abort-signal',
    className: 'AbortSignal',
    specId: 'whatwg',
    specUrl: 'https://dom.spec.whatwg.org/#interface-AbortSignal',
    pinnedRef: 'WHATWG DOM Living Standard, §3.4 (AbortSignal)',
    entities: [
      { name: 'AbortSignal',               kind: 'class',         tranche: 1 },
      { name: 'prototype.throwIfAborted',  kind: 'method',        tranche: 1 },
      { name: 'abort',                     kind: 'static-method', tranche: 1 },
      { name: 'any',                       kind: 'static-method', tranche: 1 },
      { name: 'timeout',                   kind: 'static-method', tranche: 1 },
      // Properties (not generated as pages — no callable sig)
      { name: 'prototype.aborted',         kind: 'property', tranche: 1 },
      { name: 'prototype.reason',          kind: 'property', tranche: 1 },
      { name: 'prototype.onabort',         kind: 'property', tranche: 1 },
    ],
  },
  {
    domain: 'web-platform',
    topic: 'url/url-search-params',
    className: 'URLSearchParams',
    specId: 'whatwg',
    specUrl: 'https://url.spec.whatwg.org/#interface-urlsearchparams',
    pinnedRef: 'WHATWG URL Living Standard, §8.1 (URLSearchParams class)',
    entities: [
      { name: 'URLSearchParams',           kind: 'class',   tranche: 1 },
      { name: 'prototype.append',          kind: 'method',  tranche: 1 },
      { name: 'prototype.delete',          kind: 'method',  tranche: 1 },
      { name: 'prototype.entries',         kind: 'method',  tranche: 2 },
      { name: 'prototype.forEach',         kind: 'method',  tranche: 2 },
      { name: 'prototype.get',             kind: 'method',  tranche: 1 },
      { name: 'prototype.getAll',          kind: 'method',  tranche: 1 },
      { name: 'prototype.has',             kind: 'method',  tranche: 1 },
      { name: 'prototype.keys',            kind: 'method',  tranche: 2 },
      { name: 'prototype.set',             kind: 'method',  tranche: 1 },
      { name: 'prototype.sort',            kind: 'method',  tranche: 1 },
      { name: 'prototype.toString',        kind: 'method',  tranche: 1 },
      { name: 'prototype.values',          kind: 'method',  tranche: 2 },
      // Properties (not generated as pages — no callable sig)
      { name: 'prototype.size',            kind: 'property', tranche: 2 },
    ],
  },
  {
    domain: 'web-platform',
    topic: 'fetch/form-data',
    className: 'FormData',
    specId: 'whatwg',
    specUrl: 'https://xhr.spec.whatwg.org/#interface-formdata',
    pinnedRef: 'WHATWG XHR Living Standard, §6 (FormData)',
    entities: [
      { name: 'FormData',                  kind: 'class',   tranche: 1 },
      { name: 'prototype.append',          kind: 'method',  tranche: 1 },
      { name: 'prototype.delete',          kind: 'method',  tranche: 1 },
      { name: 'prototype.entries',         kind: 'method',  tranche: 2 },
      { name: 'prototype.forEach',         kind: 'method',  tranche: 2 },
      { name: 'prototype.get',             kind: 'method',  tranche: 1 },
      { name: 'prototype.getAll',          kind: 'method',  tranche: 1 },
      { name: 'prototype.has',             kind: 'method',  tranche: 1 },
      { name: 'prototype.keys',            kind: 'method',  tranche: 2 },
      { name: 'prototype.set',             kind: 'method',  tranche: 1 },
      { name: 'prototype.values',          kind: 'method',  tranche: 2 },
    ],
  },
];

// ── Generator ────────────────────────────────────────────────────────────

function run() {
  const date = new Date().toISOString().slice(0, 10);
  const root = new URL('../../', import.meta.url).pathname;

  let generated = 0;
  let skippedProperty = 0;
  let skippedNoSig = 0;
  let skippedNoCallable = 0;

  for (const universe of UNIVERSES) {
    const { domain, topic, className, entities } = universe;

    for (const entity of entities) {
      const { name: entityName, kind } = entity;

      if (kind === 'property') {
        skippedProperty++;
        continue; // Properties need a different template — skip for now
      }

      const spec = buildSpec({
        domain,
        topic,
        className,
        entityName,
        specId: universe.specId,
        specUrl: universe.specUrl,
        pinnedRef: universe.pinnedRef,
        date,
      });

      if (!spec) {
        console.warn(`SKIP (no declaration): ${domain}/${topic}#${entityName}`);
        skippedNoSig++;
        continue;
      }

      const page = assembleReference(spec);
      if (!page) {
        // Not callable (property sig or constructor) — assembleReference returned null
        if (kind !== 'class') console.warn(`SKIP (not callable): ${domain}/${topic}#${entityName}`);
        skippedNoCallable++;
        continue;
      }

      // Write the page
      const slugPath = spec.slug;
      const dir = join(root, `content/reference/${domain}/${topic}`);
      mkdirSync(dir, { recursive: true });
      const filePath = join(dir, `${slugPath}.mdx`);
      writeFileSync(filePath, page);
      console.log(`WROTE ${filePath.replace(root, '')}`);
      generated++;
    }
  }

  console.log(`\nDone: ${generated} pages generated, ${skippedProperty} properties skipped (need property template), ${skippedNoSig} skipped (no declaration), ${skippedNoCallable} skipped (class/not callable).`);
}

run();
