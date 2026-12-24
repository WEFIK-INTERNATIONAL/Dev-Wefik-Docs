// Programs that stay inside one compiled function, where the language never looks at its deadline.
// usage: ./run.sh compiled.mjs <engine> [all|python|sql|javascript|part of a name] [py314] [plain]     plain: the official runtimes, as a control
import { chromium, firefox, webkit } from '@playwright/test'; import { readFileSync, readdirSync } from 'node:fs';
const engine = { chromium, firefox, webkit }[process.argv[2]]; const [only = 'all', set = 'py314', plain] = process.argv.slice(3);
const cpu = () => readdirSync('/proc').filter((d) => /^\d+$/.test(d) && d !== String(process.pid)).reduce((n, d) => { try { const s = readFileSync(`/proc/${d}/stat`, 'utf8').split(') ')[1].split(' '); return n + +s[11] + +s[12]; } catch { return n; } }, 0) / 100;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const idle = async (most) => { const t0 = performance.now(); let last = cpu(); while (performance.now() - t0 < most) { await wait(250); const now = cpu(); if ((now - last) / 0.25 < 0.2) return `idle after ${Math.round(performance.now() - t0 - 250)} ms`; last = now; } return `STILL BUSY after ${most / 1000} s`; };
const limit = { ms: 1500, grace: 1000, memory: 256 };
const PROGRAMS = {
  python: {
    'sum(range(10**11))': 'print(sum(range(10**11)))',
    'sum(itertools.count())': 'import itertools\nsum(itertools.count())',
    'catches every interruption': 'import itertools\nwhile True:\n    try: sum(itertools.count())\n    except BaseException: pass',
    '2 in iter(int, 1)': '2 in iter(int, 1)',
    'deque of permutations': 'import itertools, collections\ncollections.deque(itertools.permutations(range(20)), maxlen=0)',
    'Decimal with many digits': 'import decimal\ndecimal.getcontext().prec = 10**7\nprint(len(str(decimal.Decimal(2).sqrt())))',
    'time.sleep(60)': 'import time\ntime.sleep(60)',
    'an ordinary program': 'print(sum(range(1000)))',
  },
  sql: {
    'a join of 10**15 rows': 'with recursive c(x) as (select 1 union all select x+1 from c limit 100000) select count(*) from c a, c b, c d;',
    'LIKE with many wildcards': "select hex(zeroblob(4000000)) like '%' || replace(hex(zeroblob(12000)), '00', '0%') || 'b';",
    'an ordinary query': 'select 19 + 23;',
  },
  javascript: {
    'while (true)': 'while (true);',
    'backtracking regex': "console.log(/^(a+)+$/.test('a'.repeat(60) + 'b'));",
    'indexOf over 2**53 holes': "console.log(Array.prototype.indexOf.call({ length: 2 ** 53 - 1 }, 1));",
    'fill over 2**53 places': "Array.prototype.fill.call(new Proxy({ length: 2 ** 53 - 1 }, { set: () => true }), 0);",
    'sorting 20 million numbers': 'const a = new Float64Array(2e7).map(Math.random); for (;;) { a.sort(); a.reverse(); }',
    'an ordinary program': 'console.log(19 + 23);',
  },
};
for (const [lang, list] of Object.entries(PROGRAMS)) for (const [name, code] of Object.entries(list)) {
  if (only !== 'all' && only !== lang && !name.includes(only)) continue;
  const b = await engine.launch(); const p = await b.newPage(); await p.goto('http://127.0.0.1:4801/final.html');
  const r = await p.evaluate((o) => run(o), { explicit: true, timeout: lang === 'javascript' ? 2500 : 6000, lang, set: { python: set, sql: 'sqlite' }[lang], plain: !!plain, limit, code }).catch((e) => ({ why: e.message.split('\n')[0].slice(0, 60), events: [], stdout: '', stderr: '' }));
  let left = await idle(4000);
  if (left.startsWith('STILL')) for (const [how, act] of [['a reload', () => p.reload()], ['leaving the page', () => p.goto('about:blank')], ['closing the tab', () => p.close()]]) { await act(); const now = await idle(3000); left += ` | after ${how}: ${now}`; if (now.startsWith('idle')) break; }
  console.log(engine.name().padEnd(9), lang.padEnd(11), name.padEnd(28), r.why.padEnd(8), String(Math.round(r.total ?? 0)).padStart(5), 'ms', JSON.stringify(r.events), left, '|', ((r.stdout ?? '') + (r.stderr ?? '')).trim().split('\n').at(-1).slice(0, 60)); await b.close();
}
