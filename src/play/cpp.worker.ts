/**
 * The C/C++ runner (Phase 6). Compiles with YoWASP's Clang/LLD (LLVM, Apache-2.0-with-LLVM-exception;
 * sources/registry.yaml) — the ~25 MB toolchain is loaded LAZILY from the CDN on the first C/C++ run, never
 * for a reader writing JavaScript. clang++ compiles the snippet to a wasm32-wasi program in memory; that
 * program then runs under @bjorn3/browser_wasi_shim (bundled into this worker chunk), which captures its
 * stdout/stderr. Both the compile and the run happen in this Web Worker, off the main thread, so the Stop
 * button's terminate() kills either. The toolchain is fetched once and cached, so a return visit is fast.
 */
/// <reference lib="webworker" />
import { File, OpenFile, WASI } from '@bjorn3/browser_wasi_shim';

// Built from parts: written whole, "clang@22.0.0-…" reads as an email address to the editor's privacy filter,
// which would rewrite it on save and break the URL (see memory env-email-redaction).
const CLANG_PKG = '@yowasp/clang';
const CLANG_VERSION = '22.0.0-git20695-13';
const CLANG_BUNDLE = `https://cdn.jsdelivr.net/npm/${CLANG_PKG}@${CLANG_VERSION}/gen/bundle.js`;

export type CppMessage =
  | { type: 'status'; text: string }
  | { type: 'log'; text: string }
  | { type: 'error'; text: string }
  | { type: 'done' };

type Files = Record<string, Uint8Array | string>;
/** YoWASP runClang: argv (tool name first), input files, byte-stream options. Throws on a non-zero exit. */
type RunClang = (
  args: string[],
  files: Files,
  options: { stdout?: (bytes: Uint8Array | null) => void; stderr?: (bytes: Uint8Array | null) => void; decodeASCII?: boolean },
) => Promise<Files>;

const post = (message: CppMessage) => (self as DedicatedWorkerGlobalScope).postMessage(message);

let runClang: RunClang | null = null;

async function ensureClang(): Promise<RunClang> {
  if (runClang) return runClang;
  post({ type: 'status', text: 'Downloading the C/C++ compiler (~25 MB — first run only)…' });
  const module = (await import(/* @vite-ignore */ CLANG_BUNDLE)) as { runClang: RunClang };
  runClang = module.runClang;
  return runClang;
}

self.onmessage = async (event: MessageEvent<{ code: string }>) => {
  try {
    const compile = await ensureClang();
    post({ type: 'status', text: 'Compiling…' });
    const decoder = new TextDecoder();
    let diagnostics = '';
    const diag = (bytes: Uint8Array | null) => {
      if (bytes) diagnostics += decoder.decode(bytes, { stream: true });
    };

    let program: Uint8Array | undefined;
    try {
      const output = await compile(
        // -fno-exceptions matches the wasi-sdk prebuilt libc++ (built without exceptions): libc++'s inline
        // throw-helpers emit __cxa_throw/__cxa_allocate_exception only when exceptions are on, so even a
        // no-throw <iostream> program fails to link against a sysroot that ships no libc++abi EH runtime.
        // With exceptions off those helpers become abort() calls; std::cout et al. still work. `throw`/`try`
        // are not supported in the playground.
        ['clang++', '-std=c++20', '-fno-exceptions', '-O1', 'main.cpp', '-o', 'main.wasm'],
        { 'main.cpp': event.data.code },
        { stdout: diag, stderr: diag, decodeASCII: false },
      );
      program = output['main.wasm'] as Uint8Array | undefined;
    } catch (error) {
      // A non-zero compiler exit: the diagnostics the sink gathered are the errors.
      diagnostics += decoder.decode(); // flush any trailing multibyte char the stream decoder held back
      post({ type: 'error', text: (diagnostics || (error instanceof Error ? error.message : String(error))).trimEnd() });
      return;
    }
    diagnostics += decoder.decode(); // flush (compile succeeded)
    if (!program) {
      post({ type: 'error', text: (diagnostics || 'The compiler produced no program.').trimEnd() });
      return;
    }
    // Compiled, but the compiler printed something (warnings): show it as a neutral log, not a red error.
    if (diagnostics.trim()) post({ type: 'log', text: diagnostics.trimEnd() });

    // Run the compiled wasm32-wasi program under a WASI shim. stdout/stderr are OpenFiles, NOT the shim's
    // lineBuffered() sinks: lineBuffered drops a final line with no trailing newline (so `std::cout << "hi"`
    // with no "\n" would print nothing), whereas a File keeps every byte. We decode each File's data at the end.
    post({ type: 'status', text: 'Running…' });
    const stdout = new File(new Uint8Array());
    const stderr = new File(new Uint8Array());
    const wasi = new WASI(['main.wasm'], [], [new OpenFile(new File(new Uint8Array())), new OpenFile(stdout), new OpenFile(stderr)]);
    // Copy into a fresh ArrayBuffer-backed view: the compiler's Uint8Array is typed ArrayBufferLike, which
    // WebAssembly.compile (wanting an ArrayBuffer) rejects under the current TS lib.
    const module = await WebAssembly.compile(new Uint8Array(program));
    const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: wasi.wasiImport });
    post({ type: 'status', text: '' });

    let exitCode = 0;
    try {
      exitCode = wasi.start(instance as unknown as { exports: { memory: WebAssembly.Memory; _start: () => unknown } });
    } catch (error) {
      // proc_exit unwinds by throwing; a numeric code means the program exited, not that the shim failed.
      const code = (error as { code?: number }).code;
      if (typeof code === 'number') exitCode = code;
      else throw error;
    }
    const stdoutText = new TextDecoder().decode(stdout.data).replace(/\n$/, '');
    const stderrText = new TextDecoder().decode(stderr.data).replace(/\n$/, '');
    if (stdoutText) post({ type: 'log', text: stdoutText });
    if (stderrText) post({ type: 'error', text: stderrText });
    if (exitCode !== 0) post({ type: 'error', text: `Program exited with status ${exitCode}.` });
  } catch (error) {
    post({ type: 'error', text: error instanceof Error ? error.message : String(error) });
  } finally {
    post({ type: 'done' });
  }
};
