/**
 * Go example executor — the analogue of probe/example.ts's pyExample/jsExample for the Go standard library.
 *
 * It builds a candidate call from a `go doc` signature, compiles and runs a complete `package main` program
 * with `go run`, and records the REAL stdout. It is refusal-based: a parameter whose type has no safe sample
 * value (unicode.SpecialCase, a bare interface, a pointer, a map, a channel, io.Reader, a generic) or a function
 * that returns nothing to print is REFUSED (returns null) — never a fabricated example (CLAUDE.md §6). Nothing is
 * recorded that `go run` did not actually print.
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
 * The params are the first balanced (…) group (so a parenthesized multi-return like `(int, error)` stays with
 * the return, not the params). A Go param is `name type`; consecutive params may share a trailing type
 * (`a, b string`). A func-typed param's type contains spaces, so the name/type split is on the FIRST space. */
export function goSignatureParts(sig: string): { name: string; params: GoParam[]; returns: string } | null {
  const s = sig.trim();
  const head = /^func\s+([A-Za-z0-9_]+)\s*\(/.exec(s);
  if (!head) return null;
  const name = head[1]!;
  const open = s.indexOf('(');
  let depth = 0;
  let close = -1;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')') {
      depth--;
      if (depth === 0) { close = i; break; }
    }
  }
  if (close === -1) return null;
  const inner = s.slice(open + 1, close).trim();
  let returns = s.slice(close + 1).trim();
  if (returns.startsWith('(') && returns.endsWith(')')) returns = returns.slice(1, -1).trim();

  const params: GoParam[] = [];
  if (inner) {
    const pending: string[] = [];
    for (const raw of splitTop(inner)) {
      const t = raw.trim();
      if (!t) continue;
      const sp = t.indexOf(' ');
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
    // A trailing bare name with no type (an unnamed-param signature) is dropped, so the generated call will not
    // match arity and the candidate is refused at compile time — never guessed.
  }
  return { name, params, returns };
}

const STRING_SAMPLES = ['"Hello, World"', '"o"', '"0"', '"x"'];

// For the affix / equality functions, the SECOND string-ish argument is chosen to be a real prefix / suffix /
// case-variant / equal value of the first ("Hello, World"), so the example's headline result is a meaningful
// true (or a clean trimmed string) rather than an unrelated false. The value is still a plain literal the real
// function acts on — the output is whatever Go prints, never fabricated.
const SECOND_STRING: Record<string, string> = {
  HasPrefix: '"Hello"',
  TrimPrefix: '"Hello"',
  CutPrefix: '"Hello"',
  HasSuffix: '"World"',
  TrimSuffix: '"World"',
  CutSuffix: '"World"',
  EqualFold: '"HELLO, WORLD"',
  Equal: '"Hello, World"',
};

interface Sample {
  value: string;
  imports?: string[];
}

/** A safe Go literal for a supported parameter type, or null to REFUSE (no sample we would trust). */
function sample(type: string, counter: { s: number; e: number }, pkg: string, fn: string): Sample | null {
  // A rune predicate / mapper: a simple inline literal, needing no extra import.
  if (/^func\s*\([^)]*\brune\b[^)]*\)\s*bool$/.test(type)) return { value: "func(r rune) bool { return r == ',' }" };
  if (/^func\s*\([^)]*\brune\b[^)]*\)\s*rune$/.test(type)) return { value: "func(r rune) rune { if r == 'o' { return '0' }; return r }" };
  switch (type) {
    case 'string':
      // strconv parsers want a parseable string; a Bool parser wants a bool string, not "42".
      if (pkg === 'strconv' && counter.s === 0) {
        counter.s++;
        return { value: /Bool/.test(fn) ? '"true"' : '"42"' };
      }
      if (counter.s === 1 && SECOND_STRING[fn]) {
        counter.s++;
        return { value: SECOND_STRING[fn]! };
      }
      return { value: STRING_SAMPLES[Math.min(counter.s++, STRING_SAMPLES.length - 1)]! };
    case '[]byte':
      if (counter.s === 1 && SECOND_STRING[fn]) {
        counter.s++;
        return { value: `[]byte(${SECOND_STRING[fn]})` };
      }
      return { value: `[]byte(${STRING_SAMPLES[Math.min(counter.s++, STRING_SAMPLES.length - 1)]})` };
    case '[][]byte':
      counter.s++; // advance so a following separator argument differs from the "a"/"b" elements
      return { value: '[][]byte{[]byte("a"), []byte("b")}' };
    case 'error':
      return { value: `errors.New("${['a', 'b', 'c'][counter.e++ % 3]}")`, imports: ['errors'] };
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
      return { value: '3' };
    case 'float32':
    case 'float64':
      return { value: '3.5' };
    case 'bool':
      return { value: 'true' };
    case 'rune':
      return { value: "'o'" };
    case 'byte':
      return { value: "'x'" };
    case '[]string':
      counter.s++; // advance so a following separator argument differs from the elements
      return { value: '[]string{"a", "b", "c"}' };
    case '[]int':
      return { value: '[]int{1, 2, 3}' };
    default:
      return null; // unicode.SpecialCase, interface, pointer, map, chan, io.Reader, any, generic … — refuse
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
  const counter = { s: 0, e: 0 };
  const imports = new Set<string>(['fmt', pkg]);
  const args: string[] = [];
  for (const p of parsed.params) {
    const first = sample(p.type, counter, pkg, name);
    if (!first) return null; // an unsupported parameter type → refuse the whole example
    first.imports?.forEach((i) => imports.add(i));
    args.push(first.value);
    if (p.variadic) {
      // A variadic parameter gets a second value so the example is not trivially empty.
      const second = sample(p.type, counter, pkg, name);
      if (second) {
        second.imports?.forEach((i) => imports.add(i));
        args.push(second.value);
      }
    }
  }
  const expr = `${pkg}.${name}(${args.join(', ')})`;
  // Print each return shape as the thing it is: []byte as its string, [][]byte as a list of quoted strings
  // (not raw byte numbers), everything else with Println (which handles multi-value returns).
  const printer =
    parsed.returns === '[]byte' ? `fmt.Printf("%s\\n", ${expr})`
    : parsed.returns === '[][]byte' ? `fmt.Printf("%q\\n", ${expr})`
    : parsed.returns === '[]rune' ? `fmt.Printf("%c\\n", ${expr})`
    : `fmt.Println(${expr})`;
  const importBlock = [...imports].sort().map((i) => `\t"${i}"`).join('\n');
  const program = `package main\n\nimport (\n${importBlock}\n)\n\nfunc main() {\n\t${printer}\n}\n`;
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
