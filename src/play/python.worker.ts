/**
 * The Python runner (Phase 2). Full CPython via Pyodide (MPL-2.0; sources/registry.yaml, pinned 314.0.8),
 * loaded LAZILY — the ~10 MB runtime downloads only when someone actually runs Python, never for a reader
 * writing JavaScript. It runs in this Web Worker, off the main thread, so the Stop button's terminate()
 * kills it like any other run. stdout/stderr stream back; load stages are reported as real status, not a
 * spinner. The runtime is fetched once and then served from the browser/HTTP cache, so a return visit is fast.
 */
/// <reference lib="webworker" />

const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';

export type PyMessage =
  | { type: 'status'; text: string }
  | { type: 'log'; text: string }
  | { type: 'error'; text: string }
  | { type: 'done' };

interface Pyodide {
  runPythonAsync(code: string): Promise<unknown>;
  setStdout(options: { batched: (text: string) => void }): void;
  setStderr(options: { batched: (text: string) => void }): void;
}

const post = (message: PyMessage) => (self as DedicatedWorkerGlobalScope).postMessage(message);

let pyodide: Pyodide | null = null;
let loading: Promise<Pyodide> | null = null;

function ensure(): Promise<Pyodide> {
  if (pyodide) return Promise.resolve(pyodide);
  loading ??= (async () => {
    post({ type: 'status', text: 'Downloading Python (~10 MB — first run only)…' });
    const module = (await import(/* @vite-ignore */ `${PYODIDE}pyodide.mjs`)) as {
      loadPyodide: (options: { indexURL: string }) => Promise<Pyodide>;
    };
    post({ type: 'status', text: 'Starting Python…' });
    const py = await module.loadPyodide({ indexURL: PYODIDE });
    py.setStdout({ batched: (text) => post({ type: 'log', text }) });
    py.setStderr({ batched: (text) => post({ type: 'error', text }) });
    pyodide = py;
    return py;
  })();
  return loading;
}

self.onmessage = async (event: MessageEvent<{ code: string }>) => {
  try {
    const py = await ensure();
    post({ type: 'status', text: '' }); // ready — clear the loading line before output
    const result = await py.runPythonAsync(event.data.code);
    if (result !== undefined && result !== null) post({ type: 'log', text: String(result) });
  } catch (error) {
    post({ type: 'error', text: error instanceof Error ? error.message : String(error) });
  } finally {
    post({ type: 'done' });
  }
};
