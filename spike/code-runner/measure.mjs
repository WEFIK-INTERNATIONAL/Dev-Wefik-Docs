import { chromium, firefox, webkit } from '@playwright/test'; import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const [which, part = 'all', repeats = '3', plain] = process.argv.slice(2); const engine = { chromium, firefox, webkit }[which]; const b = await engine.launch(); const base = 'http://127.0.0.1:4801/';
const page = async () => { const p = await b.newPage(); await p.goto(base); return p; }; let p = await page(); const run = (o) => p.evaluate((x) => window.run(x), o);
const cpu = () => readdirSync('/proc').filter((d) => /^\d+$/.test(d) && d !== String(process.pid)).reduce((n, d) => { try { const s = readFileSync(`/proc/${d}/stat`, 'utf8').split(') ')[1].split(' '); return n + +s[11] + +s[12]; } catch { return n; } }, 0) / 100;
const idle = async () => { await new Promise((r) => setTimeout(r, 300)); const a = cpu(); await new Promise((r) => setTimeout(r, 1500)); return +((cpu() - a) / 1.5).toFixed(2); };
const med = (a) => Math.round(a.sort((x, y) => x - y)[a.length >> 1]); const res = { engine: engine.name(), version: b.version() }; const say = (...a) => console.log(engine.name().padEnd(9), ...a);
const SNIPPET = `import sys
print("tomllib:", end=" ")
try:
    import tomllib; print("there")
except ImportError as e: print(type(e).__name__)
try:
    exec('names = ["Asha", "Ravi"]; print(f"{", ".join(names)}")')
except SyntaxError as e: print("nested quotes in an f-string: SyntaxError")
try:
    from string.templatelib import Template; print("t-strings: there")
except ImportError as e: print("t-strings:", type(e).__name__)
try:
    pritn("hello")
except NameError as e: print(e)
`;
if (part === 'all' || part.startsWith('py')) { res.python = {}; for (const set of part.startsWith('py3') ? part.split(',') : ['py310', 'py311', 'py312', 'py313', 'py314']) { const rs = []; for (let i = 0; i < +repeats; i++) rs.push(await run({ lang: 'python', set, plain: !!plain, code: SNIPPET })); const r = rs[0]; if (r.why !== 'done') { say(set, r.why, r.text ?? r.stderr); continue; } res.python[set] = { version: r.version, start: med(rs.map((x) => x.started)), run: med(rs.map((x) => x.ms)), total: med(rs.map((x) => x.total)), output: r.stdout }; say(plain ? 'official ' : 'rewritten', set, 'Python', r.version, '| start', res.python[set].start, 'ms | whole run', res.python[set].total, 'ms'); } }
if (part === 'all' || part === 'others') {
  const js = await run({ lang: 'javascript', code: 'const { 0: a = 1 } = []; console.log([1,2,3].reduce((x, y) => x + y, 0)); await 0; console.log("done");' }); say('JavaScript:', js.why, JSON.stringify(js.stdout), Math.round(js.total), 'ms', js.stderr); res.js = js;
  const sql = await run({ lang: 'sql', set: 'sqlite', code: "create table orders(id integer primary key, city text, total int); insert into orders(city,total) values('Pune',120),('Delhi',80),('Pune',40); select city, sum(total) from orders group by city order by 2 desc;" }); say('SQL:', sql.why, 'SQLite', sql.version, JSON.stringify(sql.stdout), 'start', Math.round(sql.started), 'ms, whole run', Math.round(sql.total), 'ms', sql.stderr, sql.text ?? ''); res.sql = sql;
}
if (part === 'all' || part === 'stop') { res.stop = {}; const before = await idle();
  for (const [name, job] of Object.entries({ 'JavaScript endless loop': { lang: 'javascript', code: 'for(;;){}' }, 'Python endless loop': { lang: 'python', set: 'py314', code: 'while True: pass' }, 'SQL endless query': { lang: 'sql', set: 'sqlite', code: 'with recursive c(x) as (select 1 union all select x+1 from c) select count(*) from c;' }, '40 busy nested workers': { lang: 'javascript', code: 'for (let i = 0; i < 40; i++) new Worker(URL.createObjectURL(new Blob(["for(;;){}"]))); await new Promise(() => {});' } })) { const r = await run({ ...job, timeout: 4000 }); const after = await idle(); const next = await run({ lang: 'javascript', code: 'console.log(1)' }); res.stop[name] = { why: r.why, removed: r.removed, cpuAfter: after, nextRun: next.why }; say(name + ':', r.why, '| removed in', r.removed.toFixed(1), 'ms | processors busy afterwards', after, '(before', before + ')', '| next run', next.why); }
  const flood = await run({ lang: 'python', set: 'py314', code: 'while True: print("x" * 80)' }); say('endless print:', flood.why, 'after', Math.round(flood.total - (flood.started ?? 0)), 'ms with', flood.stdout.length, 'characters'); res.stop.flood = { why: flood.why, chars: flood.stdout.length };
}
if (part === 'memory') { for (const memory of [256, 512]) { const r = await run({ lang: 'python', set: 'py314', limit: { memory }, timeout: 30000, code: 'data = []\ntry:\n    while True: data.append(bytearray(16_000_000))\nexcept MemoryError: print("MemoryError after", len(data) * 16, "MB")' }).catch((e) => ({ why: 'page died: ' + e.message.split('\n')[0] })); say('memory bomb, limit', memory, 'MB:', r.why, JSON.stringify(r.stdout ?? ''), (r.stderr ?? '').slice(0, 200), r.text ?? ''); } }
writeFileSync(`result-${part}-${engine.name()}.json`, JSON.stringify(res, null, 1)); await b.close();
