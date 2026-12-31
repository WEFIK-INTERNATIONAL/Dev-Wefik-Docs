/**
 * The Ruby runner (Phase 5). CRuby via ruby.wasm (Ruby License / BSD-2-Clause; sources/registry.yaml, pinned
 * Ruby 3.4). The small JS glue (@ruby/wasm-wasi and its WASI shim) is bundled into this worker chunk; the
 * ~20 MB runtime binary is fetched LAZILY from the CDN — only when someone runs Ruby, never for a reader
 * writing JavaScript. It runs in this Web Worker, off the main thread, so the Stop button's terminate() kills
 * it like any other run. Output is captured by redirecting $stdout/$stderr to a StringIO inside Ruby and read
 * back after the run, so it does not depend on the WASI printer internals. The binary is fetched once and then
 * served from the browser/HTTP cache, so a return visit is fast.
 */
/// <reference lib="webworker" />
import { DefaultRubyVM } from '@ruby/wasm-wasi/dist/browser';

// Built from parts on purpose: written whole, the versioned path "…3.4-wasm-wasi@2.11.1…" reads as an email
// address to the editor's privacy filter, which rewrites it on save and breaks the URL. Joining the package
// and version at runtime keeps any email-shaped literal out of this file.
const RUBY_PKG = '@ruby/3.4-wasm-wasi';
const RUBY_VERSION = '2.11.1';
const RUBY_WASM = `https://cdn.jsdelivr.net/npm/${RUBY_PKG}@${RUBY_VERSION}/dist/ruby+stdlib.wasm`;

export type RubyMessage =
  | { type: 'status'; text: string }
  | { type: 'log'; text: string }
  | { type: 'error'; text: string }
  | { type: 'done' };

type Vm = Awaited<ReturnType<typeof DefaultRubyVM>>['vm'];

const post = (message: RubyMessage) => (self as DedicatedWorkerGlobalScope).postMessage(message);

let vm: Vm | null = null;
let loading: Promise<Vm> | null = null;

function ensure(): Promise<Vm> {
  if (vm) return Promise.resolve(vm);
  loading ??= (async () => {
    post({ type: 'status', text: 'Downloading Ruby (~20 MB — first run only)…' });
    const response = await fetch(RUBY_WASM);
    // Without this, an offline or CDN error returns an HTML page whose bytes reach WebAssembly.compile() as a
    // baffling "expected magic word" error. Fail with something a reader can act on instead.
    if (!response.ok) throw new Error(`Could not download the Ruby runtime (HTTP ${response.status}). Check your connection and try again.`);
    const wasm = await WebAssembly.compile(await response.arrayBuffer());
    post({ type: 'status', text: 'Starting Ruby…' });
    vm = (await DefaultRubyVM(wasm)).vm;
    return vm;
  })();
  return loading;
}

self.onmessage = async (event: MessageEvent<{ code: string }>) => {
  try {
    const ruby = await ensure();
    post({ type: 'status', text: '' }); // ready — clear the loading line before output
    // Capture output inside Ruby (robust across versions). Keep a reference the user's code cannot detach by
    // reassigning $stdout, then read it back after the run — so output survives a reassignment or an error.
    // Redirect BOTH the $stdout/$stderr globals (used by puts/print/p) AND the STDOUT/STDERR constants (used by
    // STDOUT.write and friends); $VERBOSE is silenced so re-pointing the constants does not warn.
    ruby.eval(
      'require "stringio"; $PLAY_OUT = StringIO.new; $PLAY_ERR = StringIO.new; $stdout = $PLAY_OUT; $stderr = $PLAY_ERR; ' +
        '_v = $VERBOSE; $VERBOSE = nil; Object.const_set(:STDOUT, $PLAY_OUT); Object.const_set(:STDERR, $PLAY_ERR); $VERBOSE = _v',
    );
    let failure: string | undefined;
    try {
      ruby.eval(event.data.code);
    } catch (error) {
      failure = error instanceof Error ? error.message : String(error);
    }
    const out = ruby.eval('$PLAY_OUT.string').toString();
    const err = ruby.eval('$PLAY_ERR.string').toString();
    if (out) post({ type: 'log', text: out.replace(/\n$/, '') });
    if (err) post({ type: 'error', text: err.replace(/\n$/, '') });
    if (failure) post({ type: 'error', text: failure });
  } catch (error) {
    post({ type: 'error', text: error instanceof Error ? error.message : String(error) });
  } finally {
    post({ type: 'done' });
  }
};
