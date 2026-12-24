// Writes the page in its final form: the sandbox document inside the page, and both under the strictest policy that works.
import { createHash } from 'node:crypto'; import { readFileSync, writeFileSync } from 'node:fs';
const script = (html) => /<script>([\s\S]*)<\/script>/.exec(html)[1];
const page = script(readFileSync('public/app.html', 'utf8')), frame = script(readFileSync('public/frame.html', 'utf8'));
const hash = `'sha256-${createHash('sha256').update(frame).digest('base64')}'`;
const inner = `default-src 'none'; script-src ${hash} blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'; form-action 'none'; base-uri 'none'`;
const outer = `default-src 'none'; script-src 'self' ${hash} blob: 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self'; style-src 'self'; img-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'`;
const document = (policy) => `<!doctype html><meta charset="utf-8"><meta http-equiv="content-security-policy" content="${policy}"><title>sandbox</title><script>${frame}</script>`;
writeFileSync('public/final.js', `${page}\nwindow.SANDBOX = ${JSON.stringify({ wasm: document(inner), plain: document(inner.replace(" 'wasm-unsafe-eval'", '')) })};\nconst plain = window.run; window.run = (o) => plain({ srcdoc: SANDBOX[o.lang === 'javascript' && !o.allowWasm ? 'plain' : 'wasm'], ...o });\n`);
writeFileSync('public/final.html', '<!doctype html><meta charset="utf-8"><title>the site</title><body><script src="/final.js"></script>');
writeFileSync('policy.json', JSON.stringify({ outer, inner }, null, 1));
