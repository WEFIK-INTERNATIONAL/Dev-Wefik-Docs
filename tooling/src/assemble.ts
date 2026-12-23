/** Joins builds of parts of the site, made with WEFIK_SHARD, into one directory. */
import { cpSync, existsSync, globSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ConfigError } from './lib/root.ts';

export function joinParts(parts: string[], dist: string, domains: string[]): number {
  // Check first: the next step deletes what is in dist/.
  const absent = parts.find((part) => !existsSync(part));
  if (absent) throw new ConfigError(`${absent} does not exist`);
  if (parts.includes(dist)) throw new ConfigError('The result goes to dist/, so no part can be there. Move it first');
  let files = 0;
  rmSync(dist, { recursive: true, force: true });
  for (const part of parts) {
    for (const file of globSync('**/*', { cwd: part })) {
      const from = join(part, file);
      const to = join(dist, file);
      if (!statSync(from).isFile()) continue;
      if (existsSync(to)) {
        // Every part holds the scripts and fonts its pages use, so the same file may come twice.
        if (readFileSync(from).equals(readFileSync(to))) continue;
        throw new ConfigError(`${file} is not the same in every part. Build all of them from one commit, with the same settings`);
      }
      mkdirSync(dirname(to), { recursive: true });
      cpSync(from, to);
      files += 1;
    }
  }
  const missing = [
    ...(existsSync(join(dist, 'index.html')) ? [] : ['site']),
    ...domains.filter((domain) => !existsSync(join(dist, domain, 'index.html'))),
  ];
  if (missing.length) throw new ConfigError(`No part contains ${missing.join(', ')}`);
  return files;
}
