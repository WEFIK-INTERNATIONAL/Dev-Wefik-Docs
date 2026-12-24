import { chromium, firefox, webkit } from '@playwright/test'; import { readFileSync, readdirSync } from 'node:fs';
const engine = { chromium, firefox, webkit }[process.argv[2]]; const b = await engine.launch(); const p = await b.newPage(); await p.goto('http://127.0.0.1:4801/');
const cpu = () => readdirSync('/proc').filter((d) => /^\d+$/.test(d) && d !== String(process.pid)).reduce((n, d) => { try { const s = readFileSync(`/proc/${d}/stat`, 'utf8').split(') ')[1].split(' '); return n + +s[11] + +s[12]; } catch { return n; } }, 0) / 100;
const busy = async () => { const a = cpu(); await new Promise((r) => setTimeout(r, 600)); return ((cpu() - a) / 0.6).toFixed(2); };
const go = async (name, job) => { const r = await p.evaluate((o) => run(o), { timeout: 12000, ...job }); console.log(engine.name().padEnd(9), name.padEnd(34), r.why.padEnd(8), 'after', String(Math.round(r.total - (r.started ?? 0))).padStart(5), 'ms', JSON.stringify(r.events), '| busy afterwards', await busy(), '|', (r.stderr || r.text || r.stdout).trim().split('\n').at(-1).slice(0, 90)); };
const limit = { ms: 1500, grace: 1000 };
const list = process.argv[3] ? process.argv[3].split(',') : ['py310', 'py311', 'py312', 'py313', 'py314'];
for (const set of list) { await go(set + ' while True: pass', { lang: 'python', set, limit, code: 'while True: pass' }); await go(set + ' refuses to stop', { lang: 'python', set, limit, code: 'while True:\n    try:\n        while True: pass\n    except BaseException: pass' }); }
await go('SQL endless query', { lang: 'sql', set: 'sqlite', limit, code: 'with recursive c(x) as (select 1 union all select x+1 from c) select count(*) from c;' });
await go('py314 a normal program', { lang: 'python', set: 'py314', limit, code: 'print(sum(range(1000)))' });
await b.close();
