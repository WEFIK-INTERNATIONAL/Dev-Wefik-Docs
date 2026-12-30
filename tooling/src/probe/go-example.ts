/**
 * Go example executor — the analogue of probe/example.ts's pyExample/jsExample for the Go standard library.
 *
 * It builds a candidate call from a `go doc` signature, compiles and runs a complete `package main` program
 * with `go run`, and records the REAL stdout. It is refusal-based: a parameter whose type has no safe sample
 * value (a func, interface, pointer, map, channel, struct, io.Reader, …) or a function that returns nothing to
 * print is REFUSED (returns null) — never given a fabricated example (CLAUDE.md §6). Nothing is recorded that
 * `go run` did not actually print.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface GoParam {
  name: string;
  type: string;
  variadic: boolean;
}

/** Split on top-level commas, respecting (), [], {} and <> nesting. */
function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (c === ',' && depth === 0) {
      out.push(s.slice(start, i));
      start = i + 1;
    }
  }
  out.push(s.slice(start));
  return out;
}

/** Parse a `go doc` func line — `func Name(params) returns` — into its name, params and return text.
 * Go lets consecutive params share a trailing type (`a, b string`); that grouping is expanded here. */
export function goSignatureParts(sig: string): { name: string; params: GoParam[]; returns: string } | null {
  const m = /^func\s+([A-Za-z0-9_]+)\s*\(([\s\S]*)\)\s*(.*)$/.exec(sig.trim());
  if (!m) return null;
  const name = m[1]!;
  const inner = m[2]!.trim();
  const returns = m[3]!.trim().replace(/^\(/, '').replace(/\)$/, '').trim();
  const params: GoParam[] = [];
  if (inner) {
    const pending: string[] = [];
    for (const raw of splitTop(inner)) {
      const t = raw.trim();
      if (!t) continue;
      const sp = t.lastIndexOf(' ');
      if (sp === -1) {
        pending.push(t); // a bare name; its type is the next typed part's (Go grouped params)
        continue;
      }
      const names = [...pending, t.slice(0, sp).trim()];
      pending.length = 0;
      let type = t.slice(sp + 1).trim();
      const variadic = type.startsWith('...');
      if (variadic) type = type.slice(3);
      for (const n of names) params.push({ name: n, type, variadic });
    }
    // A trailing bare name with no type (an unnamed-param signature) leaves `pending` non-empty; those params
    // are left out, so the generated call will not match arity and the candidate is refused at compile time.
  }
  return { name, params, returns };
}

const STRING_SAMPLES = ['"Hello, World"', '"o"', '"0"', '"x"'];

/** A safe Go literal for a supported parameter type, or null to REFUSE (no sample we would trust). */
function sample(type: string, counter: { s: number }, pkg: string): string | null {
  switch (type) {
    case 'string':
      // strconv parsers want a parseable string; everything else reads better with real text.
      if (pkg === 'strconv' && counter.s === 0) {
        counter.s++;
        return '"42"';
      }
      return STRING_SAMPLES[Math.min(counter.s++, STRING_SAMPLES.length - 1)]!;
    case '[]byte':
      return `[]byte(${STRING_SAMPLES[Math.min(counter.s++, STRING_SAMPLES.length - 1)]})`;
    case 'int':
    case 'int8':
    case 'int16':
    case 'int32':
    case 'int64':
    case 'uint':
    case 'uint8':
    case 'uint16':
    case 'uint32':
    case 'uint64':
    case 'uintptr':
      return '3';
    case 'float32':
    case 'float64':
      return '3.5';
    case 'bool':
      return 'true';
    case 'rune':
      return "'o'";
    case 'byte':
      return "'x'";
    case '[]string':
      return '[]string{"a", "b", "c"}';
    case '[]int':
      return '[]int{1, 2, 3}';
    default:
      return null; // func, interface, pointer, map, chan, struct, io.Reader, any … — refuse
  }
}

export interface GoExample {
  /** The complete, runnable `package main` program. */
  program: string;
  /** The real stdout the program printed. */
  output: string;
  target: string;
}

/** Build, run, and record a one-line example for `pkg.name`, or null if it cannot be built or does not run. */
export function goExample(pkg: string, name: string, sig: string): GoExample | null {
  const parsed = goSignatureParts(sig);
  if (!parsed || !parsed.returns) return null; // nothing to print → refuse
  const counter = { s: 0 };
  const args: string[] = [];
  for (const p of parsed.params) {
    const value = sample(p.type, counter, pkg);
    if (value === null) return null; // an unsupported parameter type → refuse the whole example
    args.push(value);
  }
  const expr = `${pkg}.${name}(${args.join(', ')})`;
  // A []byte result prints as a list of byte numbers under Println; show it as the string it is.
  const printer = parsed.returns === '[]byte' ? `fmt.Printf("%s\\n", ${expr})` : `fmt.Println(${expr})`;
  const program = `package main\n\nimport (\n\t"fmt"\n\t"${pkg}"\n)\n\nfunc main() {\n\t${printer}\n}\n`;
  const dir = mkdtempSync(join(tmpdir(), 'wefik-go-'));
  try {
    writeFileSync(join(dir, 'sample.go'), program);
    const result = spawnSync('go', ['run', 'sample.go'], {
      cwd: dir,
      encoding: 'utf8',
      timeout: 60_000,
      // Inherit the environment (and the warm default build cache) — this is a generation tool, and the
      // generated program only calls stdlib + fmt, so it reads nothing from the environment.
      env: process.env,
    });
    if (result.error || result.status !== 0) return null; // did not compile or run cleanly → refuse
    return { program, output: result.stdout.replace(/\n$/, ''), target: 'go@1.26' };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
