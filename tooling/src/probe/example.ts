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
import { pySignature } from './signature.ts';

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

export interface ExampleUniverse {
  topic: string;
  entities: { name: string }[];
}

/** Every entity for which a verified example could be executed. JS example generation is not built yet. */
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
  return { examples, language: parts[1] === 'javascript' ? 'js' : 'other' };
}
