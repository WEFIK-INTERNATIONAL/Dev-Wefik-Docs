import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { ConfigError } from './root.ts';

/**
 * Timestamps are on because Astro's parser has them on: an unquoted date becomes a Date in both, so
 * the schema rejects it in both instead of only at build time.
 */
export const parseYaml = (text: string): unknown => parse(text, { customTags: ['timestamp'] });

export function readYaml<T>(root: string, file: string): T {
  try {
    return parseYaml(readFileSync(join(root, file), 'utf8')) as T;
  } catch (error) {
    throw new ConfigError(`${file}: ${error instanceof Error ? error.message : error}`);
  }
}
