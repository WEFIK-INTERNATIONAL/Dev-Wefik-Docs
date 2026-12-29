/**
 * Backfill executed examples into existing JS builtin reference pages that lack them.
 *
 * For each page under content/reference/languages/javascript/builtins/ that does not already
 * have a <Example verify="run"> block, this script:
 *   1. Reads the page's frontmatter to find the entity name and topic.
 *   2. Derives the class name and member name from those.
 *   3. Calls jsExample() — which EXECUTES the method in real Node — to get a verified expression
 *      and output. If jsExample() returns null, the page is skipped unchanged.
 *   4. Inserts the <Example> block into the MDX body before ## Caveats or ## Compatibility,
 *      adding an ## Examples heading if neither is present.
 *
 * Run with:  node --import tsx/esm tooling/src/backfill-js-examples.ts
 * Or:        pnpm tsx tooling/src/backfill-js-examples.ts
 *
 * The script is idempotent: re-running it on a page that already has an example is a no-op.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { jsExample } from './probe/example.ts';
import { jsClassName } from './probe/probe.ts';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/\/$/, '');
const BUILTINS_DIR = join(ROOT, 'content/reference/languages/javascript/builtins');

interface PageInfo {
  file: string;
  className: string;
  memberName: string;
}

/** Extract className and memberName from a page's frontmatter. Returns null on parse failure. */
function parsePageInfo(file: string): PageInfo | null {
  const text = readFileSync(file, 'utf8');
  if (text.includes('verify="run"')) return null; // already has an executed example

  // Extract the topic segment
  const topicMatch = /^topic:\s*"([^"]+)"/m.exec(text);
  if (!topicMatch) return null;
  const topicParts = topicMatch[1]!.split('/');
  const segment = topicParts[topicParts.length - 1]!;
  const className = jsClassName(segment);

  // Extract the first entity — format: "languages/javascript/builtins/array#prototype.at"
  const entityMatch = /^\s+- "languages\/javascript\/builtins\/[^#"]+#([^"]+)"/m.exec(text);
  if (!entityMatch) return null;
  const memberName = entityMatch[1]!;

  return { file, className, memberName };
}

/** Build the MDX block for a verified example. */
function exampleBlock(expression: string, output: string): string {
  return [
    '',
    '## Examples',
    '',
    '<Example verify="run" target="node@22" title="Verified by execution">',
    '```js',
    `console.log(${expression});`,
    '```',
    '',
    '```',
    output,
    '```',
    '</Example>',
    '',
  ].join('\n');
}

/** Insert the example block into the page body before ## Caveats or ## Compatibility. */
function insertExample(text: string, block: string): string {
  // Find ## Caveats first; fall back to ## Compatibility; fall back to end of file.
  const caveatsIdx = text.indexOf('\n## Caveats');
  const compatIdx = text.indexOf('\n## Compatibility');
  const insertAt = caveatsIdx !== -1 ? caveatsIdx : compatIdx !== -1 ? compatIdx : text.length;
  return text.slice(0, insertAt) + '\n' + block + text.slice(insertAt);
}

function main(): void {
  const classes = readdirSync(BUILTINS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  let tried = 0;
  let added = 0;
  let skipped = 0;

  for (const cls of classes) {
    const dir = join(BUILTINS_DIR, cls);
    const files = readdirSync(dir).filter((f) => f.endsWith('.mdx')).map((f) => join(dir, f));

    for (const file of files) {
      const info = parsePageInfo(file);
      if (!info) continue; // already has example or parse failed

      tried++;
      const example = jsExample(info.className, info.memberName);
      if (!example) {
        skipped++;
        process.stderr.write(`skip  ${info.className}.${info.memberName}\n`);
        continue;
      }

      const original = readFileSync(file, 'utf8');
      const patched = insertExample(original, exampleBlock(example.expression, example.output));
      writeFileSync(file, patched, 'utf8');
      added++;
      process.stdout.write(`added ${info.className}.${info.memberName}  →  console.log(${example.expression}) = ${example.output}\n`);
    }
  }

  process.stdout.write(`\nDone. ${added} examples added, ${skipped} skipped (of ${tried} without examples).\n`);
}

main();
