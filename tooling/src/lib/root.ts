import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** A problem with the setup rather than with content. The CLI exits 2 on these. */
export class ConfigError extends Error {}

/** Repository root: the nearest directory at or above `from` that holds the page schema. */
export function findRoot(from = process.env.WEFIK_ROOT ?? process.cwd()): string {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'schemas/page.schema.json'))) return dir;
    if (dir === dirname(dir)) throw new ConfigError(`No schemas/page.schema.json at or above ${from}`);
  }
}
