// The server is stopped for real. Which way of making the sandbox still works?
import { chromium, firefox, webkit } from '@playwright/test'; import { spawn } from 'node:child_process'; import { readFileSync } from 'node:fs';
const engine = { chromium, firefox, webkit }[process.argv[2]]; const b = await engine.launch(); const c = await b.newContext(); const p = await c.newPage(); const base = 'http://127.0.0.1:4801/';
await p.goto(base); await p.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; }); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller);
const frame = readFileSync('public/frame.html', 'utf8');
const policy = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src 'none'";
const srcdoc = frame.replace('<meta charset="utf-8">', `<meta charset="utf-8"><meta http-equiv="content-security-policy" content="${policy}">`);
const sql = { lang: 'sql', set: 'sqlite', code: "select 'offline ' || 1 + 1, sqlite_version()", timeout: 8000 }; const py = { lang: 'python', set: 'py314', code: 'print("offline", 1 + 1)', timeout: 15000 };
const say = async (when) => { for (const [name, o] of [['sandbox from the server', {}], ['sandbox written into the page (srcdoc)', { srcdoc }]]) { const r = await p.evaluate((x) => run(x), { ...sql, ...o }).catch((e) => ({ why: 'error ' + e.message.split('\n')[0] })); console.log(engine.name().padEnd(9), when.padEnd(8), name.padEnd(40), r.why, JSON.stringify(r.stdout ?? '')); } };
await say('online'); spawn('pkill', ['-f', '^node server.mjs']); await new Promise((r) => setTimeout(r, 700)); console.log('server answers:', await fetch(base).then(() => 'yes', () => 'no')); await say('offline');
const r = await p.evaluate((x) => run(x), { ...py, srcdoc }); console.log(engine.name().padEnd(9), 'offline  Python 3.14 in srcdoc', r.why, JSON.stringify(r.stdout), r.stderr ?? '');
const reload = await p.reload().then(() => p.evaluate((x) => run(x), { ...sql, srcdoc })).then((x) => x.why + ' ' + JSON.stringify(x.stdout), (e) => e.message.split('\n')[0]); console.log(engine.name().padEnd(9), 'offline  after reloading the page:', reload);
await b.close();
