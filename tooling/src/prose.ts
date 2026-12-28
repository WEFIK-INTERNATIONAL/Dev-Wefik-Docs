/**
 * Prose from observations, never recall.
 *
 * Each sentence is derived from an artifact the page already holds — a signature field, a compat row, or
 * an executed example — and carries a `trace` to it. renderProse refuses any sentence whose trace is
 * empty, so a sentence with no artifact behind it cannot be written. No builder here produces a claim
 * about performance, security, history, or what a reader should do: those are interpretation, not
 * observation, and stay for a human. The prose is still `confidence: unverified`.
 */
import type { CompatRow } from './compat/bcd.ts';

export interface Sentence {
  text: string;
  trace: string;
}

interface ProseFacts {
  params?: { name: string; optional: boolean }[];
  returns?: string | null;
  compat?: CompatRow[];
  examples?: { expression: string; output: string }[];
}

/** Build one sentence per artifact present. With no artifacts it writes nothing. */
export function proseFrom(facts: ProseFacts): Sentence[] {
  const out: Sentence[] = [];
  if (facts.params) {
    if (facts.params.length === 0) {
      out.push({ text: 'It takes no arguments.', trace: 'signature' });
    } else {
      const names = facts.params.map((p) => `\`${p.name}\`${p.optional ? ' (optional)' : ''}`);
      out.push({ text: `It takes ${facts.params.length} parameter${facts.params.length > 1 ? 's' : ''}: ${names.join(', ')}.`, trace: 'signature' });
    }
  }
  if (facts.returns) out.push({ text: `It returns a \`${facts.returns}\`.`, trace: 'signature' });
  if (facts.compat?.length) {
    const supported = facts.compat.filter((c) => c.since !== null).map((c) => `${c.target} ${c.since}`);
    const never = facts.compat.filter((c) => c.since === null).map((c) => c.target);
    const parts: string[] = [];
    if (supported.length) parts.push(`supported since ${supported.join(', ')}`);
    if (never.length) parts.push(`never in ${never.join(', ')}`);
    if (parts.length) out.push({ text: `Per browser-compat-data it is ${parts.join('; ')}.`, trace: 'compat' });
  }
  for (const ex of facts.examples ?? []) {
    out.push({ text: `\`${ex.expression}\` evaluates to \`${ex.output}\`.`, trace: 'example' });
  }
  return out;
}

/** Join the sentences, refusing any that is not traced to an artifact. */
export function renderProse(sentences: Sentence[]): string {
  for (const sentence of sentences) {
    if (!sentence.trace) throw new Error(`untraceable prose sentence refused: "${sentence.text}"`);
  }
  return sentences.map((s) => s.text).join(' ');
}
