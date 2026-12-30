/**
 * Runs or parses the code samples in the corpus.
 *
 * A sample tagged node@22 only ever runs on Node 22. When that version is not installed, Docker
 * supplies it; when neither is available the check fails rather than reporting a result it did not
 * obtain.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, globSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Code } from './lib/body.ts';
import { fileBeside, type Corpus, type Page } from './lib/corpus.ts';
import type { Finding } from './validate/rules.ts';

interface Language {
  runtime: 'node' | 'python' | 'bash' | 'json' | 'go';
  extension: string;
}
const LANGUAGES: Record<string, Language> = {
  js: { runtime: 'node', extension: 'mjs' },
  javascript: { runtime: 'node', extension: 'mjs' },
  python: { runtime: 'python', extension: 'py' },
  py: { runtime: 'python', extension: 'py' },
  bash: { runtime: 'bash', extension: 'sh' },
  sh: { runtime: 'bash', extension: 'sh' },
  json: { runtime: 'json', extension: 'json' },
  go: { runtime: 'go', extension: 'go' },
};
const PARSE: Record<string, string[]> = {
  node: ['--check'],
  python: ['-I', '-c', 'import ast,sys; ast.parse(open(sys.argv[1], encoding="utf-8").read())'],
  bash: ['-n'],
};
const TIMEOUT = 20_000;

/** A command prefix that runs the wanted version inside `dir`. */
type Runner = (dir: string, args: string[]) => { command: string; args: string[] };
const runners = new Map<string, Runner | undefined>();

const versionOf = (command: string) =>
  /(\d+(?:\.\d+)+)/.exec(spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 5000 }).stdout ?? '')?.[1];
const matches = (actual: string | undefined, wanted: string) =>
  !!actual && (!wanted || `${actual}.`.startsWith(`${wanted}.`));

function findRunner(runtime: string, version: string): Runner | undefined {
  const key = `${runtime}@${version}`;
  if (runners.has(key)) return runners.get(key);
  if (runtime === 'go') {
    // `go` reports its version through the `version` subcommand, not `--version`, and runs a lone file with
    // `go run <file>` (no module needed). The toolchain is local; there is no Docker image fallback for Go.
    const actual = /(\d+(?:\.\d+)+)/.exec(spawnSync('go', ['version'], { encoding: 'utf8', timeout: 5000 }).stdout ?? '')?.[1];
    const runner: Runner | undefined = matches(actual, version) ? (_dir, args) => ({ command: 'go', args: ['run', ...args] }) : undefined;
    runners.set(key, runner);
    return runner;
  }
  const candidates = {
    node: ['node', ...globSync(`${process.env.NVM_DIR ?? join(homedir(), '.nvm')}/versions/node/v${version || '*'}*/bin/node`)],
    python: [`python${version}`, 'python3'],
    bash: ['bash'],
  }[runtime] ?? [];
  const local = candidates.find((command) => matches(versionOf(command), version));
  let runner: Runner | undefined;
  if (local) runner = (_dir, args) => ({ command: local, args });
  else if (version && spawnSync('docker', ['version'], { timeout: 5000 }).status === 0) {
    const image = `${runtime}:${version}-alpine`;
    const command = runtime === 'node' ? 'node' : 'python3';
    if (spawnSync('docker', ['image', 'inspect', image], { timeout: 5000 }).status === 0 || spawnSync('docker', ['pull', '--quiet', image], { timeout: 120_000 }).status === 0) {
      runner = (dir, args) => ({
        command: 'docker',
        args: ['run', '--rm', '--network', 'none', '--memory', '256m', '--volume', `${dir}:/work`, '--workdir', '/work', image, command, ...args],
      });
    }
  }
  runners.set(key, runner);
  return runner;
}

export interface ExampleSummary {
  ran: number;
  parsed: number;
  /** verify="none" with a stated reason. */
  excused: number;
  /** Fragments in a language with no parser here, by language. */
  unchecked: Record<string, number>;
  found: Finding[];
}

export function verifyExamples(corpus: Corpus, options: { path?: string; mode?: string } = {}): ExampleSummary {
  const summary: ExampleSummary = { ran: 0, parsed: 0, excused: 0, unchecked: {}, found: [] };
  for (const page of corpus.pages) {
    if (options.path && !page.file.startsWith(options.path)) continue;
    for (const code of page.body.codes) {
      if (options.mode && (code.verify ?? 'parse') !== options.mode) continue;
      verifyOne(corpus, page, code, summary);
    }
  }
  return summary;
}

function verifyOne(corpus: Corpus, page: Page, code: Code, summary: ExampleSummary): void {
  const label = code.title ? `"${code.title}"` : 'sample';
  const fail = (message: string): void => {
    summary.found.push({ code: 'EX004', level: 'error', file: page.file, line: code.line, message: `${label}: ${message}` });
  };

  if (code.verify === 'none') {
    summary.excused++;
    return;
  }
  const language = LANGUAGES[code.lang];
  if (!language) {
    if (code.verify) fail(`no runner for verify="${code.verify}" on "${code.lang || 'no language'}"`);
    else summary.unchecked[code.lang || 'plain text'] = (summary.unchecked[code.lang || 'plain text'] ?? 0) + 1;
    return;
  }
  // A fragment in running text is not tagged, but its syntax can still be checked for free.
  const mode = code.verify ?? 'parse';
  if (mode !== 'run' && mode !== 'parse') return fail(`no runner for verify="${mode}" yet`);
  if (language.runtime === 'json') {
    try {
      JSON.parse(code.value);
      summary.parsed++;
    } catch (error) {
      fail(`not valid JSON: ${error instanceof Error ? error.message : error}`);
    }
    return;
  }

  const [target = '', version = ''] = (code.target ?? '').split('@');
  if (target && target !== language.runtime) return fail(`target ${target} cannot run ${code.lang} code`);
  const runner = findRunner(language.runtime, version);
  if (!runner) return fail(`${language.runtime} ${version} is not installed and Docker could not provide it, so this was not checked`);

  const dir = mkdtempSync(join(tmpdir(), 'wefik-example-'));
  try {
    const file = code.title && /^[\w-]+\.\w+$/.test(code.title) ? code.title : `sample.${language.extension}`;
    writeFileSync(join(dir, file), code.value);
    for (const name of code.requires) {
      const path = fileBeside(corpus.root, page.file, name);
      if (!path) return fail(`requires "${name}", which is not a file next to the page`);
      copyFileSync(path, join(dir, name));
    }
    const { command, args } = runner(dir, mode === 'parse' ? [...(PARSE[language.runtime] ?? []), file] : [file]);
    // Samples get no environment beyond PATH, so CI secrets never reach them. Go is the one exception: the
    // toolchain refuses to build without a cache, so it gets a GOCACHE/GOPATH inside the throwaway sample dir
    // (still just paths — no host environment, so no secrets reach the sample either).
    const env: Record<string, string> = { PATH: process.env.PATH ?? '' };
    if (language.runtime === 'go') {
      env.GOCACHE = join(dir, '.gocache');
      env.GOPATH = join(dir, '.gopath');
      env.GOFLAGS = '-mod=mod';
    }
    const result = spawnSync(command, args, { cwd: dir, encoding: 'utf8', timeout: TIMEOUT, env });
    const last = (result.stderr ?? '').trim().split('\n').filter((l) => /\w/.test(l));
    if (result.error || result.status !== 0) {
      return fail(`${mode === 'parse' ? 'does not parse' : `exited ${result.status ?? 'on timeout'}`}: ${last.find((l) => /Error/.test(l)) ?? last.at(-1) ?? result.error?.message ?? ''}`);
    }
    if (mode === 'parse') {
      summary.parsed++;
      return;
    }
    const actual = result.stdout.trimEnd();
    if (code.output === undefined && actual) return fail(`prints output the page does not show:\n${actual}`);
    if (code.output !== undefined && actual !== code.output.trimEnd()) {
      return fail(`printed\n${actual}\nbut the page shows\n${code.output.trimEnd()}`);
    }
    summary.ran++;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
