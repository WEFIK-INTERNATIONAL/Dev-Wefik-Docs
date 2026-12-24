// What a program can still reach once the browser has been taken away from it.
import { chromium, firefox, webkit } from '@playwright/test'; const engine = { chromium, firefox, webkit }[process.argv[2]]; const b = await engine.launch(); const p = await b.newPage(); await p.goto('http://127.0.0.1:4801/final.html');
const limit = { ms: 3000, grace: 1000, memory: 256 }; const go = async (name, job) => { const r = await p.evaluate((o) => run(o), { explicit: true, timeout: 9000, limit, ...job }).catch((e) => ({ why: e.message.split('\n')[0], events: [], stdout: '', stderr: '' })); console.log(engine.name().padEnd(9), name.padEnd(40), r.why.padEnd(8), JSON.stringify(r.events), '|', ((r.stdout ?? '') + (r.stderr ?? '')).trim().replace(/\n/g, ' / ').slice(-(+process.argv[3] || 420))); };
await go('leftovers of the browser in Python', { lang: 'python', set: 'py314', code: `import gc, sys
found = {}
for o in gc.get_objects():
    try:
        if "JsProxy" in type(o).__name__ or "Js" in type(o).__name__[:3]: found[str(o)[:40]] = o
    except Exception: pass
import pyodide.webloop as w, pyodide.ffi as f
for m in list(sys.modules.values()):
    for k, v in list(getattr(m, "__dict__", {}).items()):
        if type(v).__name__ == "JsProxy": found[f"{m.__name__}.{k}"] = v
print(len(found), "objects:", ", ".join(list(found)[:12]))
for name, o in list(found.items()):
    for path in ("constructor", "constructor.constructor", "WebAssembly", "self", "globalThis"):
        x = o
        try:
            for part in path.split("."): x = getattr(x, part)
            if path in ("WebAssembly", "self", "globalThis"): print("REACHED", path, "from", name)
            elif path.endswith("constructor.constructor"):
                try: x("return 1")(); print("REACHED Function from", name)
                except BaseException as e: pass
        except BaseException: pass
from pyodide.ffi import create_proxy
import asyncio
seen = []
st = next((o for n, o in found.items() if "setTimeout" in n or "setTimeout" in str(o)[:60]), None)
print("setTimeout:", "found" if st is not None else "not found")
if st is not None:
    st(create_proxy(lambda this: seen.append(this), capture_this=True), 0); await asyncio.sleep(0.05)
    for this in seen: print("this is", str(this)[:40], "| WebAssembly there:", hasattr(this, "WebAssembly"), "| Worker there:", hasattr(this, "Worker"))` });
await go('JavaScript asks for WebAssembly elsewhere', { lang: 'javascript', code: `console.log('WebAssembly', typeof WebAssembly, '| ShadowRealm', typeof ShadowRealm, '| Function', (() => { try { return new Function('return 1')(); } catch (e) { return e.name; } })()); try { await import('data:text/javascript,1'); console.log('data: import WORKED'); } catch (e) { console.log('data: import', e.name); }` });
if (process.argv[4] === 'flood') await go('JavaScript floods with forged messages', { lang: 'javascript', code: `const big = 'x'.repeat(1e6); for (let i = 0; i < 200; i++) self.postMessage({ type: 'stdout', text: big }); self.postMessage({ type: 'done', ok: true, version: '<img src=x onerror=alert(1)>' }); for (;;) {}` });
await go('WebAssembly left in place, policy only', { lang: 'javascript', keepWasm: true, code: `const m = new Uint8Array([0,97,115,109,1,0,0,0]); for (const [n, f] of Object.entries({ compile: () => WebAssembly.compile(m), instantiate: () => WebAssembly.instantiate(m), Module: () => new WebAssembly.Module(m) })) try { await f(); console.log(n, 'WORKED'); } catch (e) { console.log(n, 'refused:', e.name); }` });
await b.close();
