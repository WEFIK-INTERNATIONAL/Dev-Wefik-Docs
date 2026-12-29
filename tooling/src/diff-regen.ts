#!/usr/bin/env npx tsx
/**
 * Report what a regeneration changed vs the hand-authored pages: the measure of recall-era content.
 * Usage: node --import tsx tooling/src/diff-regen.ts <genRoot> <topicDir...>
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const sig = (t: string) => t.match(/<Signature[^>]*>\s*\{`([^`]*)`\}/)?.[1]?.trim() ?? '(none)';
const compat = (t: string) => {
  const block = t.match(/compat:\s*\n\s*targets:\s*\n([\s\S]*?)\nrelated:/)?.[1] ?? '';
  return [...block.matchAll(/- target:\s*(\S+)\s*\n\s*since:\s*("?[^"\n]*"?)\s*\n\s*source:\s*"?(\w+)"?/g)]
    .map((m) => `${m[1]}=${(m[2] ?? '').replace(/"/g, '')}/${m[3]}`).sort();
};
const has = (t: string, tag: string) => new RegExp(`<${tag}\\b`).test(t);
const examples = (t: string) => (t.match(/<Example\b/g) ?? []).length;

const [, , genRoot, ...topics] = process.argv;
if (!genRoot) { console.error('Usage: diff-regen.ts <genRoot> <topicDir...>'); process.exit(1); }
let sigChanged = 0, compatDiffs = 0, caveatRemoved = 0, perfRemoved = 0, relatedRemoved = 0, exDrop = 0, pages = 0;
const compatDiffList: string[] = [];
for (const topic of topics) {
  const handDir = `content/reference/languages/${topic}`;
  const genDir = join(genRoot, handDir);
  for (const f of readdirSync(genDir).filter((n) => n.endsWith('.mdx'))) {
    const handPath = join(handDir, f);
    if (!existsSync(handPath)) { console.log(`NEW (no hand page): ${topic}/${f}`); continue; }
    const hand = readFileSync(handPath, 'utf8');
    const gen = readFileSync(join(genDir, f), 'utf8');
    pages++;
    if (sig(hand) !== sig(gen)) sigChanged++;
    const hc = compat(hand).filter((r) => r.endsWith('/bcd'));
    const gc = compat(gen).filter((r) => r.endsWith('/bcd'));
    if (JSON.stringify(hc) !== JSON.stringify(gc)) { compatDiffs++; compatDiffList.push(`  ${topic}/${f}\n    hand: ${hc.join(' ')}\n    gen:  ${gc.join(' ')}`); }
    if (has(hand, 'Caveat') && !has(gen, 'Caveat')) caveatRemoved++;
    if (has(hand, 'Performance') && !has(gen, 'Performance')) perfRemoved++;
    if (/\nrelated:\s*\n\s*- relation/.test(hand) && /\nrelated: \[\]/.test(gen)) relatedRemoved++;
    if (examples(gen) < examples(hand)) exDrop++;
  }
}
console.log(`\nRegeneration diff over ${pages} pages:`);
console.log(`  signature rewritten (usage-form -> TS-typed): ${sigChanged}`);
console.log(`  BCD compat rows CHANGED (recall-era error signal): ${compatDiffs}`);
console.log(`  Caveat sections dropped:    ${caveatRemoved}`);
console.log(`  Performance sections dropped: ${perfRemoved}`);
console.log(`  curated related[] dropped:  ${relatedRemoved}`);
console.log(`  pages that lost an example:  ${exDrop}`);
if (compatDiffList.length) { console.log(`\nBCD compat differences (hand vs regenerated):`); console.log(compatDiffList.join('\n')); }
