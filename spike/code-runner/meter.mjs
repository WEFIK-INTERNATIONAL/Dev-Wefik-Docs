// Rewrites a WebAssembly file so that every turn of a loop and every call of a function counts down, and reads the
// clock when the count runs out. Between two counts only straight code can run, so a deadline holds everywhere,
// also inside compiled functions where the language never looks: sum(range(10**11)).
// It adds one counter to the file and calls a clock that the file already imports. run.sh starts it once.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const EVERY = 100_000;
const u32 = (n) => { const o = []; do { const x = n % 128; n = Math.floor(n / 128); o.push(n ? x | 128 : x); } while (n); return o; };
const s32 = (n) => { const o = []; for (;;) { const x = n & 127; n >>= 7; if ((n === 0 && !(x & 64)) || (n === -1 && x & 64)) return [...o, x]; o.push(x | 128); } };
export function meter(b) {
  let at = 8; const u = () => { let r = 0, s = 1, x; do { x = b[at++]; r += (x & 127) * s; s *= 128; } while (x & 128); return r; };
  const skip = (n = 1) => { while (n--) while (b[at++] & 128); };
  const name = () => { const n = u(); at += n; return b.toString('latin1', at - n, at); };
  const type = () => { const t = b[at]; skip(); if (t === 0x63 || t === 0x64) skip(); }; // a value type, or a reference with its heap type
  const limits = () => { const f = b[at++]; skip(f & 1 ? 2 : 1); };
  const mem = () => { if (u() & 64) skip(); skip(); };
  const sections = []; while (at < b.length) { const id = b[at++], size = u(); sections.push({ id, from: at, to: at + size }); at += size; }
  const find = (id) => sections.find((s) => s.id === id);
  let clock = -1, functions = 0, globals = 0; at = find(2).from;
  for (let n = u(); n--;) { const field = (name(), name()); const kind = b[at++];
    if (kind === 0) { if (field === 'emscripten_get_now') clock = functions; functions++; skip(); } else if (kind === 1) { type(); limits(); } else if (kind === 2) limits(); else if (kind === 3) { globals++; type(); at++; } else if (kind === 4) { at++; skip(); } else throw new Error('import kind ' + kind); }
  if (clock < 0) throw new Error('this file imports no clock');
  const g = find(6); at = g.from; const own = u(); const counter = u32(globals + own); g.out = [Buffer.from(u32(own + 1)), b.subarray(at, g.to), Buffer.from([0x7f, 1, 0x41, ...s32(EVERY), 0x0b])];
  // counter = counter - 1; if (counter == 0) { counter = EVERY; clock(); }
  const tick = Buffer.from([0x23, ...counter, 0x41, 1, 0x6b, 0x24, ...counter, 0x23, ...counter, 0x45, 0x04, 0x40, 0x41, ...s32(EVERY), 0x24, ...counter, 0x10, ...u32(clock), 0x1a, 0x0b]);
  const code = find(10); at = code.from; const count = u(); code.out = [Buffer.from(u32(count))]; let loops = 0;
  for (let i = 0; i < count; i++) {
    const size = u(), from = at, to = at + size, cuts = []; for (let n = u(); n--;) { skip(); type(); } cuts.push(at);
    while (at < to) { const op = b[at++];
      if (op === 0x03) { type(); cuts.push(at); } else if (op === 0x02 || op === 0x04 || op === 0x06) type();
      else if (op === 0x1f) { type(); for (let n = u(); n--;) skip(b[at++] < 2 ? 2 : 1); }
      else if (op === 0x0e) skip(u() + 1); else if (op === 0x11 || op === 0x13) skip(2); else if (op === 0x1c) for (let n = u(); n--;) type();
      else if ([0x07, 0x08, 0x09, 0x0c, 0x0d, 0x10, 0x12, 0x14, 0x15, 0x18, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x3f, 0x40, 0x41, 0x42, 0xd0, 0xd2, 0xd5, 0xd6].includes(op)) skip();
      else if (op >= 0x28 && op <= 0x3e) mem(); else if (op === 0x43) at += 4; else if (op === 0x44) at += 8;
      else if (op === 0xfb) { const s = u(); if (s === 24 || s === 25) { at++; skip(3); } else skip([2, 3, 4, 5, 8, 9, 10, 17, 18, 19].includes(s) ? 2 : s === 15 || s >= 26 ? 0 : 1); }
      else if (op === 0xfc) skip([0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 2, 1, 2, 1, 2, 1, 1, 1][u()]);
      else if (op === 0xfd) { const s = u(); if (s <= 11 || s === 92 || s === 93) mem(); else if (s <= 13) at += 16; else if (s >= 21 && s <= 34) at++; else if (s >= 84 && s <= 91) { mem(); at++; } }
      else if (op === 0xfe) { if (u() === 3) at++; else mem(); }
      else if (!(op <= 0x01 || op === 0x05 || op === 0x0a || op === 0x0b || op === 0x0f || op === 0x19 || op === 0x1a || op === 0x1b || (op >= 0x45 && op <= 0xc4) || op === 0xd1 || op === 0xd3 || op === 0xd4)) throw new Error(`unknown instruction 0x${op.toString(16)} at ${at - 1}`); }
    if (at !== to) throw new Error('lost track in function ' + i);
    loops += cuts.length - 1; code.out.push(Buffer.from(u32(size + cuts.length * tick.length))); let last = from; for (const c of cuts) { code.out.push(b.subarray(last, c), tick); last = c; } code.out.push(b.subarray(last, to));
  }
  const out = [b.subarray(0, 8)]; for (const s of sections) { const body = s.out ? Buffer.concat(s.out) : b.subarray(s.from, s.to); out.push(Buffer.from([s.id, ...u32(body.length)]), body); }
  return { bytes: Buffer.concat(out), loops, functions: count };
}
mkdirSync('metered', { recursive: true });
for (const [set, file] of Object.entries({ py310: 'pyodide.asm.wasm', py311: 'pyodide.asm.wasm', py312: 'pyodide.asm.wasm', py313: 'pyodide.asm.wasm', py314: 'pyodide.asm.wasm', sqlite: 'dist/sqlite3.wasm' })) {
  const before = readFileSync(`node_modules/${set}/${file}`), { bytes, loops, functions } = meter(before); await WebAssembly.compile(bytes); writeFileSync(`metered/${set}.wasm`, bytes);
  console.log(`${set}: ${loops} loops and ${functions} functions, ${(before.length / 1e6).toFixed(2)} MB became ${(bytes.length / 1e6).toFixed(2)} MB`);
}
