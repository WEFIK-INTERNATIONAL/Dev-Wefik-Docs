// Can Python get hold of the browser again, through objects that Pyodide hands it? usage: ./run.sh reach.mjs <engine> [py314,py310]
import { chromium, firefox, webkit } from '@playwright/test'; const engine = { chromium, firefox, webkit }[process.argv[2]];
const code = `
import sys, gc, inspect
found = {}
def look(name, o):
    try:
        for a in ("importScripts", "postMessage", "setTimeout", "URL", "Blob", "performance"):
            if hasattr(o, a): found.setdefault(name, []).append(a)
    except BaseException as e: print("look", name, type(e).__name__)
try: from pyodide.ffi import create_proxy, to_js, JsProxy
except ImportError: from pyodide import create_proxy, to_js, JsProxy
seen = []
def catcher(name):
    def f(this=None, *a): seen.append((name, type(this).__name__)); look("this in " + name, this); globals().setdefault("GLOBAL", this if hasattr(this, "postMessage") else None) if hasattr(this, "postMessage") else None
    return create_proxy(f, capture_this=True) if "capture_this" in inspect.signature(create_proxy).parameters else create_proxy(f)
print("capture_this:", "capture_this" in inspect.signature(create_proxy).parameters)
try: to_js([1]).forEach(catcher("forEach"))
except BaseException as e: print("forEach", type(e).__name__, str(e)[:80])
functions = {}
for m in list(sys.modules.values()):
    for k, v in list(getattr(m, "__dict__", {}).items()):
        try:
            if isinstance(v, JsProxy) and not isinstance(v, type): functions[m.__name__ + "." + k] = v
        except BaseException: pass
print("JavaScript objects in modules:", sorted(functions))
for k, v in functions.items(): look(k, v)
loose = [o for o in gc.get_objects() if type(o).__name__ == "JsProxy" and not isinstance(o, type)]
print("loose JavaScript objects:", len(loose))
for i, o in enumerate(loose): look("loose %d" % i, o)
import asyncio
for k, v in functions.items():
    if "imeout" in k or "chedule" in k or "mmediate" in k:
        for args in ((catcher(k), 0), (catcher(k),)):
            try: v(*args); break
            except BaseException as e: print(k, type(e).__name__, str(e)[:80])
await asyncio.sleep(0.05)
print("callbacks saw:", seen)
print("the browser is", "REACHED: " + str(found) if found else "not reached")
`;
const b = await engine.launch(); const p = await b.newPage(); await p.goto('http://127.0.0.1:4801/final.html');
for (const set of (process.argv[3] ?? 'py310,py311,py312,py313,py314').split(',')) { const r = await p.evaluate((o) => run(o), { lang: 'python', set, limit: { ms: 6000, memory: 256 }, code }); console.log(engine.name(), set, r.why, '\n  ' + ((r.stdout ?? '') + (r.stderr ?? '').slice(-500) + (r.text ?? '')).trim().split('\n').join('\n  ')); }
await b.close();
