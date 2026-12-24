/** Regenerates src/generated/page.ts from schemas/page.schema.json. Run with `pnpm generate`. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compile } from 'json-schema-to-typescript';
import { findRoot } from './lib/root.ts';

export const OUTPUT = 'tooling/src/generated/page.ts';

export async function generateTypes(root = findRoot()): Promise<string> {
  const text = readFileSync(join(root, 'schemas/page.schema.json'), 'utf8');
  // Dates stay ISO strings, as the schema defines them. The generator maps "format": "date" to Date.
  const schema = JSON.parse(text, (key, value) => (key === 'format' ? undefined : value));
  return compile({ ...schema, title: 'PageFrontmatter' }, 'PageFrontmatter', {
    bannerComment:
      '/** Generated from schemas/page.schema.json by `pnpm generate`. Do not edit by hand. */',
    style: { singleQuote: true, printWidth: 100 },
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = findRoot();
  writeFileSync(join(root, OUTPUT), await generateTypes(root));
  console.log(`Wrote ${OUTPUT}`);
}
