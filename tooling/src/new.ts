/** Scaffolds a page from templates/ that already passes validation. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ConfigError } from './lib/root.ts';
import { loadVocab } from './lib/vocab.ts';
import { PAGE_TYPES } from './validate/rules.ts';

const USAGE = 'Usage: wefik new <type> <domain>/<topic…>/<slug> [--handle=your-github-name]';

function defaultHandle(root: string): string {
  try {
    const name = execFileSync('git', ['config', 'user.name'], { cwd: root, encoding: 'utf8' }).trim();
    return name.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 39);
  } catch {
    return '';
  }
}

export function scaffold(root: string, type = '', path = '', handle = process.env.WEFIK_HANDLE ?? defaultHandle(root)): string {
  if (!(PAGE_TYPES as readonly string[]).includes(type)) {
    throw new ConfigError(`Unknown page type "${type}". Use one of: ${PAGE_TYPES.join(', ')}\n${USAGE}`);
  }
  const parts = path.split('/').filter(Boolean);
  const [domain = '', slug = ''] = [parts[0], parts.at(-1)];
  const topic = parts.slice(1, -1).join('/');
  if (parts.length < 3) throw new ConfigError(`"${path}" needs a domain, a topic and a slug\n${USAGE}`);
  if (!/^[a-z0-9]+([._-][a-z0-9]+)*$/.test(slug)) throw new ConfigError(`"${slug}" is not a valid slug. Use lowercase letters, digits and hyphens`);
  const vocab = loadVocab(root);
  if (!vocab.topics.has(`${domain}/${topic}`)) {
    const near = [...vocab.topics.keys()].filter((id) => id.startsWith(`${domain}/`));
    throw new ConfigError(`"${domain}/${topic}" is not a topic. ${near.length ? `Topics in ${domain}: ${near.map((id) => id.slice(domain.length + 1)).join(', ')}` : `${domain || 'That'} has no topics yet`}`);
  }
  if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/.test(handle)) throw new ConfigError(`Pass --handle=your-github-name. "${handle}" is not a usable handle`);

  const file = `content/${type}/${domain}/${topic}/${slug}.mdx`;
  if (existsSync(join(root, file))) throw new ConfigError(`${file} already exists`);

  const required = vocab.topics.get(`${domain}/${topic}`)!.requiredTargets;
  const text = readFileSync(join(root, 'templates', `${type}.mdx`), 'utf8')
    .replaceAll('DOMAIN/TOPIC/SLUG', `${domain}/${topic}/${slug}`)
    .replaceAll('domain/topic/path#EntityName', `${domain}/${topic}#${slug}`)
    .replace(/^slug: .*$/m, `slug: "${slug}"`)
    .replace(/^domain: .*$/m, `domain: ${domain}`)
    .replace(/^topic: .*$/m, `topic: "${topic}"`)
    .replaceAll('"your-handle"', `"${handle}"`)
    .replaceAll('"YYYY-MM-DD"', `"${new Date().toISOString().slice(0, 10)}"`)
    .replaceAll('REQUIRED_TARGETS', required.join(', ') || 'none declared for this topic');
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
  return file;
}
