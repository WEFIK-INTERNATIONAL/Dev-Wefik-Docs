#!/usr/bin/env npx tsx
/**
 * Python standard-library reference generator (functools, itertools, collections) — the machine-family
 * build, the analogue of gen-js-builtin.ts. The itertools/functools/collections pages were hand-authored
 * in the recall era; this regenerates each one whose signature CPython can actually report, from machine
 * sources only:
 *   - signature: CPython `inspect.signature` (tooling/src/probe/signature.ts pySignature); an entity with
 *     no inspect metadata (a C builtin such as functools.reduce) is skipped, keeping its hand page.
 *   - params:    parsed from that signature (parsePyParams), keeping *args/**kwargs.
 *   - compat & sources: PRESERVED from the existing page — Python `since` is read from CPython RST by a
 *     separate importer (compat/extract-cpython-versions.py), not re-derived here, and cpython is the Mode A
 *     citation either way.
 *   - example:   the page's existing `verify="run"` examples are kept verbatim (they re-run in CI, so they
 *     trace to the runtime), exactly as gen-js-builtin preserves them.
 * Prose becomes the honest derived "pending verification" lead, and the stale draft banner is dropped.
 *
 * Usage:
 *   node --import tsx tooling/src/gen-py-stdlib.ts <topic> [--out <dir>]
 *   node --import tsx tooling/src/gen-py-stdlib.ts python/stdlib/functools
 */
import { join } from 'node:path';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { assembleReference, parsePyParams, unionPyParams, type GenSpec } from './generate.ts';
import { pySignature } from './probe/signature.ts';
import { loadCorpus } from './lib/corpus.ts';
import type { CompatRow } from './compat/bcd.ts';

interface Src { type: string; id: string; url: string; pinned_ref: string; accessed: string }

function run(): void {
  const args = process.argv.slice(2);
  const outFlag = args.indexOf('--out');
  const outRoot = outFlag !== -1 ? args[outFlag + 1]! : new URL('../../', import.meta.url).pathname;
  const topic = args.find((a, i) => !a.startsWith('--') && (outFlag === -1 || i !== outFlag + 1));
  if (!topic) { console.error('Usage: gen-py-stdlib.ts <topic> [--out <dir>]'); process.exit(1); }

  const repoRoot = new URL('../../', import.meta.url).pathname;
  const corpus = loadCorpus(repoRoot);
  const universe = corpus.vocab.universes.get(`languages/${topic}`);
  if (!universe) { console.error(`no universe for languages/${topic}`); process.exit(1); }
  const module = topic.split('/').pop()!;
  const date = new Date().toISOString().slice(0, 10);
  const dir = join(outRoot, `content/reference/languages/${topic}`);
  mkdirSync(dir, { recursive: true });

  let wrote = 0, keptHand = 0, skipped = 0;
  for (const entity of universe.entities) {
    const name = entity.name;
    // inspect.signature for the clean cases; the __text_signature__/__doc__ fallback for C builtins it cannot
    // read (reduce, islice, deque, repeat, defaultdict). A builtin documented in several forms (islice) carries
    // more than one; a non-callable or a type with no introspectable signature (OrderedDict) carries none — skip.
    const forms = pySignature(module, [name])[0]!.signatures;
    if (!forms.length) { console.log(`  skip (no signature): ${name}`); skipped++; continue; }
    const signature = forms[0]!;
    const existing = corpus.pages.find((p) => p.data.entities?.[0] === `languages/${topic}#${name}`);
    if (!existing) { console.log(`  skip (no existing page): ${name}`); skipped++; continue; }
    const text = readFileSync(join(repoRoot, existing.file), 'utf8');
    const handExamples = [...text.matchAll(/<Example\b[\s\S]*?<\/Example>/g)].map((m) => m[0]);

    const spec: GenSpec = {
      domain: 'languages',
      topic,
      slug: existing.data.slug,
      title: `${module}.${name}`,
      entity: `languages/${topic}#${name}`,
      qualified: `${module}.${name}`,
      signature,
      signatures: forms,
      params: forms.length > 1 ? unionPyParams(forms.map(parsePyParams)) : parsePyParams(signature),
      returns: null, // CPython inspect carries no return annotation for these; leave it unverified
      compatTargets: (existing.data.compat?.targets ?? []) as CompatRow[],
      sources: ((existing.data.sources ?? []) as Src[]).map((s) => ({ type: s.type, id: s.id, url: s.url, pinned_ref: s.pinned_ref, accessed: s.accessed })),
      example: null, // hand examples are spliced below
      handle: 'wefik-generator',
      date,
      lang: 'python',
    };
    let page = assembleReference(spec);
    if (!page) { console.log(`  skip (not assemblable): ${name}`); skipped++; continue; }
    if (handExamples.length) {
      page = page.replace('## Compatibility', `## Examples\n\n${handExamples.join('\n\n')}\n\n## Compatibility`);
      keptHand++;
    }
    writeFileSync(join(dir, `${existing.data.slug}.mdx`), page);
    wrote++;
  }
  console.log(`\n${topic}: wrote ${wrote} page(s) (${keptHand} kept hand-written executed examples), skipped ${skipped}, into ${dir}`);
}

run();
