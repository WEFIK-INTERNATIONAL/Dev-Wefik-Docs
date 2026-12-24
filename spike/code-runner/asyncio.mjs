// asyncio runs on Pyodide's event loop, which uses the timers I wrapped. Does it still work? usage: ./run.sh asyncio.mjs <engine>
import { chromium, firefox, webkit } from '@playwright/test'; const engine = { chromium, firefox, webkit }[process.argv[2]];
const code = `import asyncio
async def one(n): await asyncio.sleep(0.02); return n * n
async def main():
    r = await asyncio.gather(*(one(i) for i in range(5)))
    for _ in range(3): await asyncio.sleep(0.01)
    return r
print(asyncio.run(main()))
loop = asyncio.get_event_loop()
done = []
loop.call_later(0.01, lambda: done.append("call_later ran"))
async def wait():
    await asyncio.sleep(0.05); print(done or "call_later did NOT run")
asyncio.run(wait())`;
const b = await engine.launch(); const p = await b.newPage(); await p.goto('http://127.0.0.1:4801/final.html');
for (const set of ['py310', 'py311', 'py312', 'py313', 'py314']) { const r = await p.evaluate((o) => run(o), { lang: 'python', set, limit: { ms: 6000, memory: 256 }, code }); console.log(engine.name(), set, r.why, '|', ((r.stdout ?? '') + (r.stderr ?? '').slice(-200)).trim().replace(/\n/g, ' / ')); }
await b.close();
