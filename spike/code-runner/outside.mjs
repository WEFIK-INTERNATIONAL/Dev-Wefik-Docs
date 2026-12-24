// Memory outside the limited memory: a runtime also keeps things in the browser's own memory. How much can a program take there?
// usage: ./run.sh outside.mjs <engine> [part of a name]
import { chromium, firefox, webkit } from '@playwright/test'; import { readFileSync, readdirSync } from 'node:fs';
const engine = { chromium, firefox, webkit }[process.argv[2]]; const only = process.argv[3] ?? '';
const used = () => readdirSync('/proc').filter((d) => /^\d+$/.test(d) && d !== String(process.pid)).reduce((n, d) => { try { return n + +/Private_Clean:\s+(\d+)[\s\S]*?Private_Dirty:\s+(\d+)/.exec(readFileSync(`/proc/${d}/smaps_rollup`, 'utf8')).slice(1).reduce((a, b) => +a + +b, 0); } catch { return n; } }, 0) / 1024;
const limit = { ms: 8000, grace: 1000, memory: 256 };
const P = {
  'files in Python': ['python', 'i = 0\nwhile i < 120:\n    with open(f"/tmp/{i}", "wb") as f: f.write(b"0" * 10_000_000)\n    i += 1\nprint(i * 10, "MB in files")'],
  'one long line printed': ['python', 'print("x" * 100_000_000)'],
  'copies made for JavaScript': ['python', 'from pyodide.ffi import to_js\nkeep = []\nfor i in range(120): keep.append(to_js(b"0" * 10_000_000))\nprint(len(keep) * 10, "MB in copies")'],
  'a large value from SQL': ['sql', 'select randomblob(100000000)'],
  'a long text from SQL': ['sql', "select hex(randomblob(50000000))"],
  'control: a list in Python': ['python', 'x = []\nwhile True: x.append(bytearray(1_000_000))'],
};
for (const [name, [lang, code]] of Object.entries(P)) { if (!name.includes(only)) continue;
  const b = await engine.launch(); const p = await b.newPage(); await p.goto('http://127.0.0.1:4801/final.html');
  const before = used(); let most = before; let on = true; const watch = (async () => { while (on) { most = Math.max(most, used()); await new Promise((r) => setTimeout(r, 40)); } })();
  const r = await p.evaluate((o) => run(o), { explicit: true, timeout: 14000, lang, set: lang === 'sql' ? 'sqlite' : 'py314', limit, code }).catch((e) => ({ why: 'PAGE GONE: ' + e.message.split('\n')[0].slice(0, 50), stdout: '', stderr: '' })); on = false; await watch;
  console.log(engine.name().padEnd(9), name.padEnd(28), r.why.padEnd(9), `took ${String(Math.round(most - before)).padStart(5)} MB`, '|', ((r.stdout ?? '') + (r.stderr ?? '') + (r.text ?? '')).trim().split('\n').at(-1).slice(0, 90)); await b.close(); }
