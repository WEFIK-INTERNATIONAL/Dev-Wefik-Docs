/**
 * The SQL runner (Phase 3). SQLite in the browser via sqlite-wasm (public domain + Apache-2.0;
 * sources/registry.yaml, pinned 3.55.0-build1), loaded LAZILY — the ~1 MB engine downloads only when someone
 * runs SQL, never for a reader writing JavaScript. It runs in this Web Worker, off the main thread, so the
 * Stop button's terminate() kills it like any other run. The database is in memory and fresh each run. A
 * result set comes back as columns + rows for the page to draw as a real table; errors are reported, never
 * swallowed. The engine is fetched once and then served from the browser/HTTP cache, so a return visit is fast.
 */
/// <reference lib="webworker" />

const SQLITE = 'https://cdn.jsdelivr.net/npm/@sqlite.org/sqlite-wasm@3.55.0-build1/dist/index.mjs';

export type SqlMessage =
  | { type: 'status'; text: string }
  | { type: 'log'; text: string }
  | { type: 'error'; text: string }
  | { type: 'table'; columns: string[]; rows: (string | null)[][] }
  | { type: 'done' };

interface Database {
  exec(options: { sql: string; rowMode: 'array'; columnNames: string[]; resultRows: unknown[][] }): void;
  close(): void;
}
interface Sqlite3 {
  oo1: { DB: new () => Database };
}

const post = (message: SqlMessage) => (self as DedicatedWorkerGlobalScope).postMessage(message);

let sqlite3: Sqlite3 | null = null;
let loading: Promise<Sqlite3> | null = null;

function ensure(): Promise<Sqlite3> {
  if (sqlite3) return Promise.resolve(sqlite3);
  loading ??= (async () => {
    post({ type: 'status', text: 'Downloading SQLite (~1 MB — first run only)…' });
    const module = (await import(/* @vite-ignore */ SQLITE)) as { default: () => Promise<Sqlite3> };
    post({ type: 'status', text: 'Starting SQLite…' });
    sqlite3 = await module.default();
    return sqlite3;
  })();
  return loading;
}

/** Display form for one cell: SQL NULL stays null (the page styles it), everything else is text. */
function cell(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Uint8Array) return `[blob ${value.length} B]`;
  return typeof value === 'bigint' ? value.toString() : String(value);
}

self.onmessage = async (event: MessageEvent<{ code: string }>) => {
  let db: Database | null = null;
  try {
    const api = await ensure();
    post({ type: 'status', text: '' }); // ready — clear the loading line before output
    db = new api.oo1.DB();
    const columns: string[] = [];
    const rows: unknown[][] = [];
    db.exec({ sql: event.data.code, rowMode: 'array', columnNames: columns, resultRows: rows });
    if (columns.length) {
      post({ type: 'table', columns, rows: rows.map((row) => row.map(cell)) });
      post({ type: 'log', text: `${rows.length} row${rows.length === 1 ? '' : 's'}` });
    } else {
      post({ type: 'log', text: 'Done — no rows returned.' });
    }
  } catch (error) {
    post({ type: 'error', text: error instanceof Error ? error.message : String(error) });
  } finally {
    db?.close();
    post({ type: 'done' });
  }
};
