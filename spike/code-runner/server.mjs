// 4801: the page and its files. 4802: the attacker, who writes down every knock. 4803: reads and clears that list.
import http from 'node:http'; import net from 'node:net'; import { readFileSync, existsSync } from 'node:fs'; import { extname } from 'node:path';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json' };
export const FRAME_CSP = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'; sandbox allow-scripts";
http.createServer((q, s) => {
  const path = new URL(q.url, 'http://x').pathname; const h = { 'cache-control': 'no-store' };
  let file = path.startsWith('/files/') ? `node_modules/${path.slice(7)}` : `public${path === '/' ? '/app.html' : path}`;
  // The runtimes as meter.mjs rewrote them, unless a test asks for the official file.
  if (/^\/files\/\w+\/.*\.wasm$/.test(path) && !q.url.includes('plain')) file = `metered/${path.split('/')[2]}.wasm`;
  if (file.includes('..') || !existsSync(file)) { s.writeHead(404, h); return s.end('no such file'); }
  if (path === '/frame.html' && !q.url.includes('nocsp')) h['content-security-policy'] = FRAME_CSP;
  if (path === '/final.html') h['content-security-policy'] = JSON.parse(readFileSync('policy.json', 'utf8')).outer;
  if (path === '/' || path === '/final.html') h['set-cookie'] = 'secret=of-the-site; Path=/';
  h['content-type'] = TYPES[extname(file)] ?? 'application/octet-stream'; s.writeHead(200, h); s.end(readFileSync(file));
}).listen(4801, '127.0.0.1');
let knocks = [];
const attacker = http.createServer((q, s) => { knocks.push(`${q.method} ${q.url}`); s.writeHead(200, { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'text/javascript' }); s.end('self.LOADED = true;'); });
attacker.on('upgrade', (q, socket) => { knocks.push(`UPGRADE ${q.url}`); socket.destroy(); });
attacker.on('connection', () => knocks.push('tcp')); attacker.listen(4802, '127.0.0.1');
http.createServer((q, s) => { s.writeHead(200, { 'access-control-allow-origin': '*' }); s.end(JSON.stringify(knocks)); if (q.url === '/clear') knocks = []; }).listen(4803, '127.0.0.1');
console.log('ready');
