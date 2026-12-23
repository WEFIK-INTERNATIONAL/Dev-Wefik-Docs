/** Dependency licence policy from docs/03-ingestion/01-license-compliance.md. */
import { execFileSync } from 'node:child_process';
import { ConfigError } from '../lib/root.ts';
import type { Finding } from './rules.ts';

const ALLOWED = new Set(['MIT', 'BSD', 'BSD-2-CLAUSE', 'BSD-3-CLAUSE', 'APACHE-2.0', 'ISC', 'CC0-1.0', 'UNLICENSE', 'ZLIB']);
const BLOCKED = /^(A?GPL|SSPL|BUSL)|-NC\b|NON-?COMMERCIAL|SOURCE.AVAILABLE|PROPRIETARY|UNLICENSED|COMMONS-CLAUSE|ELASTIC/;

export type Verdict = 'allowed' | 'review' | 'blocked';
const ORDER: Verdict[] = ['allowed', 'review', 'blocked'];

/** With OR you may pick the best licence. With AND every one applies, so the worst decides. */
export function judgeLicence(expression: string): Verdict {
  const text = expression.trim().toUpperCase();
  const inner = /^\(([^()]*)\)$/.exec(text)?.[1] ?? text;
  const pick = (parts: string[], best: boolean) => {
    const ranks = parts.map((part) => ORDER.indexOf(judgeLicence(part)));
    return ORDER[best ? Math.min(...ranks) : Math.max(...ranks)]!;
  };
  if (/\sOR\s/.test(inner)) return pick(inner.split(/\sOR\s/), true);
  if (/\sAND\s/.test(inner)) return pick(inner.split(/\sAND\s/), false);
  if (ALLOWED.has(inner)) return 'allowed';
  return BLOCKED.test(inner) ? 'blocked' : 'review';
}

export function checkDependencies(root: string): { packages: number; found: Finding[] } {
  let report: Record<string, { name: string; versions?: string[] }[]>;
  try {
    report = JSON.parse(
      execFileSync('pnpm', ['licenses', 'list', '--json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }),
    );
  } catch (error) {
    throw new ConfigError(`Could not list dependency licences. Run pnpm install first. ${error instanceof Error ? error.message.split('\n')[0] : ''}`);
  }
  const found: Finding[] = [];
  let packages = 0;
  for (const [licence, items] of Object.entries(report)) {
    packages += items.length;
    const verdict = judgeLicence(licence);
    if (verdict === 'allowed') continue;
    const names = items.map((item) => item.name).join(', ');
    found.push({
      code: 'LC003',
      level: verdict === 'blocked' ? 'error' : 'warning',
      file: 'pnpm-lock.yaml',
      message: verdict === 'blocked' ? `${licence} is a blocked licence: ${names}` : `${licence} needs a person's review: ${names}`,
    });
  }
  return { packages, found };
}
