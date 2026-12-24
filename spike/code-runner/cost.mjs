// What the counter of meter.mjs costs in speed, and whether results stay the same. Runs in Node, without Docker.
// usage: node cost.mjs <py310 to py314> <plain|metered>     prints the best of five runs in milliseconds, with the result
import { mkdirSync, symlinkSync, readdirSync, existsSync } from 'node:fs'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const [set, kind] = process.argv.slice(2); const from = resolve(`node_modules/${set}`), dir = resolve(`.node/${set}-${kind}`);
if (!existsSync(dir)) { mkdirSync(dir, { recursive: true }); for (const f of readdirSync(from)) symlinkSync(kind === 'metered' && f === 'pyodide.asm.wasm' ? resolve(`metered/${set}.wasm`) : `${from}/${f}`, `${dir}/${f}`); }
const { loadPyodide } = await import(pathToFileURL(`${from}/pyodide.mjs`)); const py = await loadPyodide({ indexURL: dir + '/' });
const code = `
import time, random, hashlib, json, re
def fib(n): return n if n < 2 else fib(n-1) + fib(n-2)
def words():
    d = {}
    for w in ("the quick brown fox jumps over the lazy dog " * 20000).split(): d[w] = d.get(w, 0) + 1
    return d["the"]
random.seed(1); data = [random.random() for _ in range(300000)]
T = {
 "function calls": lambda: fib(24),
 "generator": lambda: sum(i * i for i in range(1000000)),
 "dictionary": words,
 "sorting": lambda: sorted(data)[0] == min(data),
 "sum(range)": lambda: sum(range(5000000)),
 "json": lambda: len(json.dumps(json.loads(json.dumps(list(range(200000)))))),
 "regex": lambda: len(re.findall(r"\\w+ing", "sing a song of testing " * 40000)),
 "big numbers": lambda: len(hex(3 ** 200000)),
}
out = {}
for name, f in T.items():
    best = 9e9
    for _ in range(5):
        t = time.perf_counter(); r = f(); best = min(best, time.perf_counter() - t)
    out[name] = [round(best * 1000, 1), str(r)]
json.dumps(out)`;
console.log(await py.runPythonAsync(code)); process.exit(0);
