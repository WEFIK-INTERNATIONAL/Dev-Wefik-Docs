/**
 * Serves dist/ the way Cloudflare Pages does, as far as the tests need: _headers, _redirects,
 * 404.html and compression. Local use only.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};
const COMPRESSIBLE = /^(text|application\/(json|manifest|xml)|image\/svg)/;

interface HeaderRule {
  pattern: RegExp;
  headers: [string, string][];
}

export function parseHeaders(text: string): HeaderRule[] {
  const rules: HeaderRule[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (/^\S/.test(line)) {
      const source = line.trim().split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
      rules.push({ pattern: new RegExp(`^${source}$`), headers: [] });
    } else {
      const colon = line.indexOf(':');
      rules.at(-1)?.headers.push([line.slice(0, colon).trim().toLowerCase(), line.slice(colon + 1).trim()]);
    }
  }
  return rules;
}

export function createStaticServer(dist: string): Server {
  const text = (name: string) => (existsSync(join(dist, name)) ? readFileSync(join(dist, name), 'utf8') : '');
  const rules = parseHeaders(text('_headers'));
  const redirects = new Map(
    text('_redirects').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => {
      const [from = '', to = '', status = '302'] = l.trim().split(/\s+/);
      return [from, { to, status: Number(status) }];
    }),
  );
  const cache = new Map<string, Buffer>();

  return createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    let path: string;
    try {
      path = decodeURIComponent(url.pathname);
    } catch {
      response.writeHead(400).end();
      return;
    }
    const headers: Record<string, string> = {};
    for (const rule of rules) {
      if (!rule.pattern.test(path)) continue;
      for (const [name, value] of rule.headers) headers[name] = headers[name] ? `${headers[name]}, ${value}` : value;
    }
    const redirect = redirects.get(path);
    if (redirect) {
      response.writeHead(redirect.status, { ...headers, location: redirect.to }).end();
      return;
    }
    let file = normalize(join(dist, path));
    if (file !== dist && !file.startsWith(dist + sep)) file = join(dist, '404.html');
    if (existsSync(file) && statSync(file).isDirectory()) {
      if (!path.endsWith('/')) {
        response.writeHead(308, { location: `${url.pathname}/${url.search}` }).end();
        return;
      }
      file = join(file, 'index.html');
    }
    const hidden = /\/_(headers|redirects)$/.test(path);
    const status = existsSync(file) && !hidden ? 200 : 404;
    if (status === 404) file = join(dist, '404.html');
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    let content: Buffer = existsSync(file) ? readFileSync(file) : Buffer.from('Not found');

    const accepts = String(request.headers['accept-encoding'] ?? '');
    const encoding = !COMPRESSIBLE.test(type) ? '' : /\bbr\b/.test(accepts) ? 'br' : /\bgzip\b/.test(accepts) ? 'gzip' : '';
    if (encoding) {
      const key = `${encoding}:${file}:${statSync(file).mtimeMs}`;
      let packed = cache.get(key);
      if (!packed) {
        packed = encoding === 'br'
          ? brotliCompressSync(content, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })
          : gzipSync(content);
        cache.set(key, packed);
      }
      content = packed;
      headers['content-encoding'] = encoding;
      headers.vary = 'accept-encoding';
    }
    response.writeHead(status, { 'content-type': type, 'cache-control': 'public, max-age=0, must-revalidate', ...headers, 'content-length': String(content.length) });
    response.end(request.method === 'HEAD' ? undefined : content);
  });
}
