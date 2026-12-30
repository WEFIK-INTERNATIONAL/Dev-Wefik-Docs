#!/usr/bin/env npx tsx
/**
 * JavaScript builtins reference generator (Array, Object, …) — the machine-family build.
 *
 * The oldest reference pages (Array, Object) were hand-authored in the recall era. This regenerates them
 * from machine sources only, never from recall, so every fact re-derives on every build:
 *   - signature: the TypeScript lib .d.ts on disk (jsSignature)
 *   - compat:    @mdn/browser-compat-data javascript.builtins.* (CC0, Mode C) via bcdPath
 *   - example:   executed in Node, real output recorded (jsExample); never invented, never kept if it
 *                cannot be run
 * Prose becomes the honest derived "pending verification" lead. A hand-authored page is replaced
 * wholesale — a family build, not a patch — which is what retires recall-era assertions. Non-callable
 * entities (properties, the class constructor) have no signature to extract and are left untouched.
 *
 * Usage:
 *   node --import tsx tooling/src/gen-js-builtin.ts <topic> [--out <dir>]
 *   node --import tsx tooling/src/gen-js-builtin.ts javascript/builtins/array
 *   node --import tsx tooling/src/gen-js-builtin.ts javascript/builtins/object --out /tmp/gen
 */
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { assembleReference, parseJsSignature, unionOverloads, type GenSpec } from './generate.ts';
import { bcdPath, supportToTargets, type CompatRow } from './compat/bcd.ts';
import { isValidVersion } from './compat/versions.ts';
import { jsSignatures } from './probe/signature.ts';
import { jsExample } from './probe/example.ts';
import { jsClassName } from './probe/probe.ts';
import { loadCorpus } from './lib/corpus.ts';

const TARGETS_BY_ID: Record<string, { version_scheme: string }> = {
  node: { version_scheme: 'semver' }, deno: { version_scheme: 'semver' }, bun: { version_scheme: 'semver' },
  chrome: { version_scheme: 'numeric-dotted' }, firefox: { version_scheme: 'numeric-dotted' },
  safari: { version_scheme: 'numeric-dotted' }, edge: { version_scheme: 'numeric-dotted' }, ie: { version_scheme: 'numeric-dotted' },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type BcdAny = Record<string, any>;
let bcd: BcdAny | undefined;
function getBcd(): BcdAny {
  if (!bcd) {
    const require = createRequire(import.meta.url);
    bcd = require('@mdn/browser-compat-data') as BcdAny;
  }
  return bcd;
}

/** BCD compat rows for a JS builtin entity, read from javascript.builtins.<Class>.<member>.__compat. */
function bcdCompat(className: string, name: string): CompatRow[] {
  let node: BcdAny | undefined = getBcd();
  for (const seg of bcdPath(className, name)) node = node?.[seg] as BcdAny | undefined;
  const support = node?.__compat?.support as Record<string, unknown> | undefined;
  if (!support) return [];
  const isValid = (target: string, version: string): boolean => {
    const def = TARGETS_BY_ID[target];
    return def ? isValidVersion({ id: target, name: target, category: 'browser', ...def } as Parameters<typeof isValidVersion>[0], version) : false;
  };
  return supportToTargets(support as Parameters<typeof supportToTargets>[0], isValid).rows;
}

function slugFor(name: string): string {
  return name.replace(/^prototype\./, '').replace(/^Symbol\./, '').toLowerCase();
}

function displayQualified(className: string, name: string): string {
  if (name === className) return className;
  if (name.startsWith('prototype.')) return `${className}.prototype.${name.slice('prototype.'.length)}`;
  return `${className}.${name}`;
}

/** Build a GenSpec for one JS-builtin entity, or null when it has no extractable callable signature. */
function buildSpec(domain: string, topic: string, className: string, name: string, date: string): GenSpec | null {
  const raw = jsSignatures(className, name); // every overload, across the mutable and readonly interfaces
  if (raw.length === 0 || !parseJsSignature(raw[0]!)) return null; // property / non-callable — skip
  // The lib repeats each overload for Array and ReadonlyArray (T[] vs readonly T[]); collapse those duplicates.
  const norm = (s: string) => s.replace(/\breadonly /g, '');
  const signatures = raw.filter((s, i) => raw.findIndex((o) => norm(o) === norm(s)) === i);
  const { params, returns } = unionOverloads(signatures);
  const example = jsExample(className, name);
  return {
    domain, topic,
    slug: slugFor(name),
    title: `${displayQualified(className, name)}()`,
    entity: `${domain}/${topic}#${name}`,
    qualified: displayQualified(className, name),
    signature: signatures[0]!,
    signatures,
    params,
    returns,
    compatTargets: bcdCompat(className, name),
    // ecma262 is the registered authority the signature conforms to (Mode A, licence-exempt); the signature
    // itself is extracted from the TypeScript lib .d.ts, recorded in the pinned_ref. BCD is cited inline on
    // each compat row (source: bcd). This matches the existing machine-ready JS builtin pages.
    sources: [
      { type: 'spec', id: 'ecma262', url: 'https://tc39.es/ecma262/', pinned_ref: `ECMA-262, ${displayQualified(className, name)} — signature extracted from the TypeScript lib.*.d.ts; spec section to be confirmed at verification`, accessed: date },
    ],
    example: example ? { expression: example.expression, output: example.output, target: 'node@22' } : null,
    handle: 'wefik-generator',
    date,
    lang: 'js',
  };
}

function run(): void {
  const args = process.argv.slice(2);
  const outFlag = args.indexOf('--out');
  const outRoot = outFlag !== -1 ? args[outFlag + 1]! : new URL('../../', import.meta.url).pathname;
  const topic = args.find((a, i) => !a.startsWith('--') && (outFlag === -1 || i !== outFlag + 1));
  if (!topic) { console.error('Usage: gen-js-builtin.ts <topic> [--out <dir>]'); process.exit(1); }

  const repoRoot = new URL('../../', import.meta.url).pathname;
  const corpus = loadCorpus(repoRoot);
  const universe = corpus.vocab.universes.get(`languages/${topic}`);
  if (!universe) { console.error(`no universe for languages/${topic}`); process.exit(1); }

  const className = universe.entities.find((e) => e.kind === 'class' || e.kind === 'namespace')?.name ?? jsClassName(topic.split('/').pop()!);
  const date = new Date().toISOString().slice(0, 10);
  const dir = join(outRoot, `content/reference/languages/${topic}`);
  mkdirSync(dir, { recursive: true });

  let wrote = 0, withExample = 0, keptHand = 0, skipped = 0;
  for (const entity of universe.entities) {
    const spec = buildSpec('languages', topic, className, entity.name, date);
    if (!spec) { console.log(`  skip (no callable signature): ${entity.name}`); skipped++; continue; }
    // Preserve the page's existing executed examples: `verify="run"` blocks re-run in CI, so they trace to
    // the runtime artifact, not to recall. They are better than auto-samples (which cannot fill a callback
    // argument), so they win; only when a page has none do we fall back to the auto-executed example.
    const existing = join(repoRoot, `content/reference/languages/${topic}`, `${spec.slug}.mdx`);
    const handExamples = existsSync(existing)
      ? [...readFileSync(existing, 'utf8').matchAll(/<Example\b[\s\S]*?<\/Example>/g)].map((m) => m[0])
      : [];
    const autoExample = spec.example;
    if (handExamples.length) spec.example = null; // the hand examples replace the auto one
    let page = assembleReference(spec);
    if (!page) { console.log(`  skip (no callable signature): ${entity.name}`); skipped++; continue; }
    if (handExamples.length) {
      page = page.replace('## Compatibility', `## Examples\n\n${handExamples.join('\n\n')}\n\n## Compatibility`);
      keptHand++;
    }
    writeFileSync(join(dir, `${spec.slug}.mdx`), page);
    if (handExamples.length || autoExample) withExample++;
    wrote++;
  }
  console.log(`\n${topic}: wrote ${wrote} page(s) (${withExample} with an example — ${keptHand} kept hand-written executed examples), skipped ${skipped} non-callable, into ${dir}`);
}

run();
