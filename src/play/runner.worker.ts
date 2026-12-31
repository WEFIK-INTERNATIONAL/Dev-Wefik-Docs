/**
 * The JavaScript runner. User code runs here, in a Web Worker, never on the main thread — so an infinite
 * loop freezes only this worker, and the Stop button kills it with `worker.terminate()` (the one kill switch
 * that always works, because it is the browser's, not the code's). console output is captured and streamed
 * back as messages; the worker has no DOM and no page access. Errors are reported, never swallowed.
 */
/// <reference lib="webworker" />

export type RunnerMessage =
  | { type: 'log'; text: string }
  | { type: 'error'; text: string }
  | { type: 'done' };

const post = (message: RunnerMessage) => (self as DedicatedWorkerGlobalScope).postMessage(message);

/** Render a value the way a console would, without a memory address or an unbounded dump. */
function format(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value instanceof Error) return value.stack ?? `${value.name}: ${value.message}`;
  try {
    return JSON.stringify(value, (_k, v) => (typeof v === 'bigint' ? `${v}n` : v), 2) ?? String(value);
  } catch {
    return String(value); // circular or non-serialisable — fall back to the default string form
  }
}

for (const level of ['log', 'info', 'warn', 'debug', 'error'] as const) {
  console[level] = (...args: unknown[]) => post({ type: level === 'error' ? 'error' : 'log', text: args.map(format).join(' ') });
}

self.onmessage = async (event: MessageEvent<{ code: string }>) => {
  try {
    // Wrap in an async IIFE so top-level await works and `return` ends the run; strict mode by default.
    const run = new Function(`"use strict"; return (async () => {\n${event.data.code}\n})();`) as () => Promise<unknown>;
    const result = await run();
    if (result !== undefined) post({ type: 'log', text: format(result) });
  } catch (error) {
    post({ type: 'error', text: error instanceof Error ? (error.stack ?? error.message) : format(error) });
  } finally {
    post({ type: 'done' });
  }
};
