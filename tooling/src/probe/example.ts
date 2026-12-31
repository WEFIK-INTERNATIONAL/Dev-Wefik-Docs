/**
 * Example generation by execution, never by recall.
 *
 * From an entity's extracted signature, fill its required parameters with safe literal samples, run the
 * resulting expression in the real runtime, and record the ACTUAL returned value. An example survives only
 * if it ran and produced a clean, deterministic, short output; a candidate that errors, that cannot be
 * built from known samples, or that prints a memory address is discarded silently. The surviving example
 * re-runs in CI (`verify:examples`), so a runtime change that breaks it fails the build.
 */
import { spawnSync } from 'node:child_process';
import { pySignature, jsSignatures } from './signature.ts';
import { parseJsSignature } from '../generate.ts';
import { jsClassName } from './probe.ts';

export interface Param {
  name: string;
  required: boolean;
}

export interface Example {
  expression: string;
  output: string;
  source: string;
}

/** Parse an inspect-style parameter list, dropping the `*`, `/`, `*args` and `**kwargs` markers. */
export function parseParams(signature: string): Param[] {
  const inner = signature.replace(/^\(/, '').replace(/\)$/, '').trim();
  if (!inner) return [];
  const params: Param[] = [];
  for (const raw of inner.split(',')) {
    const part = raw.trim();
    if (!part || part === '*' || part === '/' || part.startsWith('*')) continue;
    params.push({ name: part.split(/[:=]/)[0]!.trim(), required: !part.includes('=') });
  }
  return params;
}

// Required-parameter name -> a safe literal to pass. A required param not matched here means no candidate.
const PY_SAMPLES: [RegExp, string][] = [
  [/^(iterable|iterator|seq|sequence|it|data|obj|arg|x|s|p)$/, "'ABCDEFG'"],
  [/^(text|string|str|line|word|content|chars|doc)$/, "'The quick brown fox'"],
  [/^(n|count|num|r|k|times|maxlen|size|stop|start|width|index|i|repeat|step)$/, '3'],
  [/^(func|function|fn|key|callable|predicate|pred)$/, '(lambda a: a)'],
  [/^(initial|initializer|default|fillvalue|value)$/, '0'],
];

function sampleFor(name: string): string | undefined {
  return PY_SAMPLES.find(([re]) => re.test(name))?.[1];
}

/** Build one candidate call from the signature's required params, or null if any lacks a known sample. */
export function pyCandidate(module: string, name: string, signature: string): string | null {
  const args: string[] = [];
  for (const param of parseParams(signature).filter((p) => p.required)) {
    const sample = sampleFor(param.name);
    if (sample === undefined) return null;
    args.push(sample);
  }
  return `${module}.${name}(${args.join(', ')})`;
}

/** An output worth recording: present, short, and free of the memory addresses that make a repr non-deterministic. */
function clean(stdout: string | undefined): string | undefined {
  const out = stdout?.trim();
  if (!out || out.length > 200 || /0x[0-9a-fA-F]+/.test(out) || /\bobject at\b/.test(out)) return undefined;
  return out;
}

function runPy(module: string, expression: string): string | undefined {
  const program = `import ${module}\nimport sys\ntry:\n    _v = repr(${expression})\nexcept Exception:\n    sys.exit(3)\nsys.stdout.write(_v)`;
  for (const command of ['python3.14', 'python3']) {
    const result = spawnSync(command, ['-I', '-c', program], { encoding: 'utf8', timeout: 20_000, env: { PATH: process.env.PATH } });
    if (result.error) continue; // interpreter missing — try the next
    return result.status === 0 ? result.stdout : undefined; // ran: output, or the expression errored
  }
  return undefined;
}

/** A verified example for a Python entity: execute the candidate, materialising an iterator if needed. */
export function pyExample(module: string, name: string): Example | null {
  const { signature } = pySignature(module, [name])[0]!;
  if (signature === null) return null;
  const candidate = pyCandidate(module, name, signature);
  if (!candidate) return null;
  const plain = clean(runPy(module, candidate));
  if (plain !== undefined) return { expression: candidate, output: plain, source: 'runtime' };
  const wrapped = clean(runPy(module, `list(${candidate})`));
  if (wrapped !== undefined) return { expression: `list(${candidate})`, output: wrapped, source: 'runtime' };
  return null;
}

// ─── JavaScript example generation ───────────────────────────────────────────

/**
 * A JS prototype-method instance expression, keyed by class name. The expression must be stable
 * across timezones and runtimes (no Date local-time, no random, no path-dependent values).
 */
const JS_INSTANCES: Record<string, string> = {
  Array: '[1, 2, 3]',
  String: "'hello'",
  Number: '(42)',
  Object: '({ a: 1, b: 2 })',
  RegExp: '/foo/',
  Date: 'new Date(0)',   // Unix epoch — UTC methods are deterministic; local-time methods are excluded by timezone diff check
  Map: "new Map([['a', 1], ['b', 2]])",
  Set: 'new Set([1, 2, 3])',
  Promise: 'Promise.resolve(42)',
};

/**
 * Fallback samples by TypeScript type name.
 * Only covers simple types that reliably produce clean, deterministic output.
 */
const JS_TYPE_SAMPLES: Record<string, string> = {
  number: '1',
  string: "'x'",
  boolean: 'true',
  T: '1',
  U: '1',
  K: "'a'",
  unknown: '1',
  any: '1',
  RegExp: '/l/g',  // global flag required for matchAll; /l/ matches 'hello' instance
};

/**
 * Name-based sample overrides. Checked before the type table so a param named "maxLength"
 * gets a value that actually demonstrates padding rather than a no-op.
 */
const JS_NAME_SAMPLES: [RegExp, string][] = [
  [/^(radix)$/, '16'],
  [/^(fractionDigits)$/, '2'],
  [/^(precision)$/, '4'],
  [/^(depth)$/, '1'],
  [/^(fromIndex|start)$/, '0'],
  [/^(maxLength|targetLength)$/, '10'],
  [/^(count)$/, '3'],
  [/^(codes?|codePoints?)$/, '65'],  // String.fromCharCode/fromCodePoint(65) → 'A'
];

/**
 * Return a safe JS literal for a TypeScript lib parameter.
 * Returns undefined when the type is too complex to fill automatically (function types, generics with constraints).
 */
function jsSampleFor(type: string, name: string): string | undefined {
  // Name-based override wins
  const nameHit = JS_NAME_SAMPLES.find(([re]) => re.test(name));
  if (nameHit) return nameHit[1];
  // Strip trailing semicolons and extract the primary (non-undefined/null) type from a union
  const stripped = type.replace(/;$/, '').trim();
  const parts = stripped.split('|').map((p) => p.trim()).filter((p) => p !== 'undefined' && p !== 'null');
  const primary = parts[0];
  if (!primary) return undefined;
  // String literal type (e.g. "NFC" | "NFD") — use the first option as-is
  if (/^"[^"]*"$/.test(primary) || /^'[^']*'$/.test(primary)) return primary;
  // Function types — too complex to fill safely
  if (primary.includes('=>') || (primary.startsWith('(') && primary.includes(')'))) return undefined;
  // Object/Symbol types (Symbol-keyed interfaces, plain object shapes) — too complex
  if (primary.startsWith('{')) return undefined;
  // Generic or complex parameterised types
  const base = primary.replace(/<.*>/, '').replace(/\[\]$/, '').trim();
  return JS_TYPE_SAMPLES[base];
}

/**
 * Build one JS candidate call from the TypeScript lib member declaration.
 * Returns null when: the declaration is not callable (property), any required param has
 * no known sample, or no instance is registered for the class.
 */
export function jsCandidate(className: string, name: string, signature: string): string | null {
  const parsed = parseJsSignature(signature);
  if (!parsed) return null; // not a callable — a plain property

  const args: string[] = [];
  for (const param of parsed.params) {
    if (param.optional || param.name.startsWith('...')) continue;
    const sample = jsSampleFor(param.type, param.name);
    if (sample === undefined) return null; // complex param — no safe sample
    args.push(sample);
  }

  const argStr = args.join(', ');

  if (name === className) {
    // Constructor
    return `new ${className}(${argStr})`;
  } else if (name.startsWith('prototype.')) {
    const methodName = name.slice('prototype.'.length);
    const instance = JS_INSTANCES[className];
    if (!instance) return null;
    return `${instance}.${methodName}(${argStr})`;
  } else {
    // Static method
    return `${className}.${name}(${argStr})`;
  }
}

/**
 * Build one JS candidate call, handling rest parameters by providing one sample element.
 * Returns null when any required non-rest param has no known sample.
 */
export function jsCandidateWithRest(className: string, name: string, signature: string): string | null {
  const parsed = parseJsSignature(signature);
  if (!parsed) return null;

  const args: string[] = [];
  for (const param of parsed.params) {
    if (param.optional) continue;
    if (param.name.startsWith('...')) {
      // Rest parameter — provide one sample using the element type (strip [])
      const elemType = param.type.replace(/\[\]$/, '').trim();
      const sample = jsSampleFor(elemType, param.name.slice(3));
      if (sample !== undefined) args.push(sample);
      continue;
    }
    const sample = jsSampleFor(param.type, param.name);
    if (sample === undefined) return null;
    args.push(sample);
  }

  const argStr = args.join(', ');
  if (name === className) return `new ${className}(${argStr})`;
  if (name.startsWith('prototype.')) {
    const instance = JS_INSTANCES[className];
    if (!instance) return null;
    return `${instance}.${name.slice('prototype.'.length)}(${argStr})`;
  }
  return `${className}.${name}(${argStr})`;
}

/**
 * A JS output worth recording: present, short, free of memory addresses and
 * non-deterministic runtime objects (Promises, functions, circular refs).
 * Strips only the trailing newline that console.log always appends; preserves
 * significant trailing whitespace (e.g. String.prototype.padEnd output).
 */
function cleanJs(stdout: string | undefined): string | undefined {
  const out = stdout?.replace(/\n$/, '');
  if (!out) return undefined;
  if (out.length > 200) return undefined;
  if (/0x[0-9a-fA-F]+/.test(out)) return undefined;      // memory address
  if (/\bobject at\b/.test(out)) return undefined;
  if (/\bPromise\s*\{/.test(out)) return undefined;       // Promise { <pending> } etc.
  if (/\[Function/.test(out)) return undefined;           // [Function: foo]
  if (/\[AsyncFunction/.test(out)) return undefined;
  if (/\[Circular/.test(out)) return undefined;
  if (/<pending>/.test(out)) return undefined;
  if (/\[.*Iterator\]/.test(out)) return undefined;       // Iterator objects — use spread instead
  return out;
}

/**
 * Execute a JS expression via console.log in Node and return the printed output.
 * Runs against three TZ settings that cover integer-hour AND half-hour-offset zones:
 *   UTC (±0), America/New_York (−5/−4), Asia/Kolkata (UTC+5:30).
 * If any output differs from the others the result is timezone-dependent and is rejected.
 * This catches local-time Date methods at both integer-hour and half-hour-offset timezones.
 */
function runJs(expression: string): string | undefined {
  const program = `try { console.log(${expression}); } catch { process.exitCode = 3; }`;
  const env = { PATH: process.env.PATH };

  const run = (tz: string): string | undefined => {
    const r = spawnSync('node', ['-e', program], { encoding: 'utf8', timeout: 10_000, env: { ...env, TZ: tz } });
    return r.status === 0 ? r.stdout : undefined;
  };

  const utc = run('UTC');
  if (!utc) return undefined;
  // Reject if any integer-hour-offset zone differs
  if (run('America/New_York') !== utc) return undefined;
  // Reject if the half-hour-offset zone (UTC+5:30) differs — catches getMinutes/setMinutes etc.
  if (run('Asia/Kolkata') !== utc) return undefined;
  return utc;
}

/**
 * Like runJs but runs the expression in a Node ES-module context (--input-type=module),
 * allowing top-level await. The expression stored in the MDX becomes `await (candidate)`
 * which is valid at the top level of a .mjs file, matching how verify:examples executes it.
 */
function runJsAsync(expression: string): string | undefined {
  // Top-level await — works in Node ESM. The expression here is the already-awaited form.
  const program = `try { console.log(${expression}); } catch { process.exitCode = 3; }`;
  const env = { PATH: process.env.PATH };

  const run = (tz: string): string | undefined => {
    const r = spawnSync('node', ['--input-type=module', '-e', program], { encoding: 'utf8', timeout: 10_000, env: { ...env, TZ: tz } });
    return r.status === 0 ? r.stdout : undefined;
  };

  const utc = run('UTC');
  if (!utc) return undefined;
  if (run('America/New_York') !== utc) return undefined;
  if (run('Asia/Kolkata') !== utc) return undefined;
  return utc;
}

/** A verified example for a JS entity: execute the candidate and record the real console.log output. */
export function jsExample(className: string, name: string): Example | null {
  const sigs = jsSignatures(className, name);
  if (sigs.length === 0) return null;

  for (const sig of sigs) {
    // Try both candidate builders: the standard one (skips rest params) and the rest-aware one.
    const candidates = [jsCandidate(className, name, sig), jsCandidateWithRest(className, name, sig)].filter(
      (c): c is string => c !== null,
    );
    // Deduplicate: if both builders produce the same string, only try it once.
    const unique = [...new Set(candidates)];

    for (const candidate of unique) {
      // 1. Synchronous execution
      const raw = runJs(candidate);
      if (raw) {
        const output = cleanJs(raw);
        if (output) return { expression: candidate, output, source: 'runtime' };

        // 2. Spread for iterator-returning expressions (e.g. String.prototype.matchAll)
        if (/\[.*Iterator\]/.test(raw)) {
          const spreadExpr = `[...(${candidate})]`;
          const spreadRaw = runJs(spreadExpr);
          if (spreadRaw) {
            const spreadOutput = cleanJs(spreadRaw);
            if (spreadOutput) return { expression: spreadExpr, output: spreadOutput, source: 'runtime' };
          }
        }
      }

      // 3. Async fallback for Promise-returning expressions.
      // The expression stored in MDX becomes `await (candidate)` — valid at top level in .mjs.
      const awaitExpr = `await (${candidate})`;
      const asyncRaw = runJsAsync(awaitExpr);
      if (asyncRaw) {
        const output = cleanJs(asyncRaw);
        if (output) return { expression: awaitExpr, output, source: 'runtime' };
      }
    }
  }

  return null;
}

export interface ExampleUniverse {
  topic: string;
  entities: { name: string }[];
}

/** Every entity for which a verified example could be executed. */
export function examplesForUniverse(universe: ExampleUniverse): { examples: Map<string, Example>; language: 'python' | 'js' | 'other' } {
  const parts = universe.topic.split('/');
  const examples = new Map<string, Example>();

  if (parts[0] === 'languages' && parts[1] === 'python') {
    const module = parts[parts.length - 1]!;
    for (const entity of universe.entities) {
      const example = pyExample(module, entity.name);
      if (example) examples.set(entity.name, example);
    }
    return { examples, language: 'python' };
  }

  if (parts[0] === 'languages' && parts[1] === 'javascript') {
    const className = jsClassName(parts[parts.length - 1]!);
    for (const entity of universe.entities) {
      const example = jsExample(className, entity.name);
      if (example) examples.set(entity.name, example);
    }
    return { examples, language: 'js' };
  }

  return { examples, language: 'other' };
}
