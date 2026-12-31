/**
 * The playground shell (Phase 1). Wires a CodeMirror 6 editor to a language picker, a theme toggle, and a
 * Run/Stop pair. JavaScript runs in a Web Worker (killable); HTML and CSS render in a sandboxed iframe. No
 * server, no storage, no network — everything here is the reader's own machine. Loaded only on /play, never
 * by a docs page (ADR-0023).
 */
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { sql } from '@codemirror/lang-sql';
import { bracketMatching, defaultHighlightStyle, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { drawSelection, EditorView, highlightActiveLine, highlightActiveLineGutter, highlightSpecialChars, keymap, lineNumbers } from '@codemirror/view';
import type { PyMessage } from './python.worker.ts';
import type { RunnerMessage } from './runner.worker.ts';
import type { SqlMessage } from './sql.worker.ts';

type Lang = 'javascript' | 'python' | 'sql' | 'html' | 'css';

const STARTERS: Record<Lang, string> = {
  javascript: `// JavaScript runs in a Web Worker. Try an infinite loop, then press Stop.\nconst squares = [1, 2, 3, 4].map((n) => n * n);\nconsole.log('squares:', squares);\n`,
  python: `# Python runs in your browser via Pyodide. The first run downloads it (~10 MB, once).\nsquares = [n * n for n in range(1, 5)]\nprint('squares:', squares)\n`,
  sql: `-- SQLite runs in your browser (sqlite-wasm). The first run downloads it (~1 MB, once).\nCREATE TABLE book (id INTEGER PRIMARY KEY, title TEXT, year INTEGER);\nINSERT INTO book (title, year) VALUES\n  ('The Art of Computer Programming', 1968),\n  ('Structure and Interpretation of Computer Programs', 1985),\n  ('The Mythical Man-Month', 1975);\n\nSELECT title, year FROM book ORDER BY year;\n`,
  html: `<!doctype html>\n<html>\n  <head>\n    <style>\n      body { font: 16px/1.6 system-ui; padding: 2rem; }\n      h1 { color: #0b63ce; }\n    </style>\n  </head>\n  <body>\n    <h1>Hello from the playground</h1>\n    <p>Edit the HTML and press Run.</p>\n  </body>\n</html>\n`,
  css: `/* Styles the sample markup in the preview. Press Run. */\nh1 { color: #5fa8ff; font-family: system-ui; }\np  { line-height: 1.7; }\nbutton { padding: 0.5rem 1rem; border-radius: 8px; }\n`,
};

const CSS_HOST = '<!doctype html><html><head><style>__CSS__</style></head><body>\n<h1>Heading</h1><p>A paragraph of sample text, styled by your CSS.</p>\n<button>A button</button>\n</body></html>';

const LANG_EXT: Record<Lang, () => ReturnType<typeof javascript>> = {
  javascript: () => javascript(),
  python: () => python() as ReturnType<typeof javascript>,
  sql: () => sql() as ReturnType<typeof javascript>,
  html: () => html() as ReturnType<typeof javascript>,
  css: () => css() as ReturnType<typeof javascript>,
};

const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

function setup(): void {
  const languageComp = new Compartment();
  const themeComp = new Compartment();
  let lang: Lang = 'javascript';
  let dark = true;

  const editor = new EditorView({
    parent: el('cm'),
    state: EditorState.create({
      doc: STARTERS.javascript,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightSpecialChars(),
        history(),
        drawSelection(),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        autocompletion(),
        highlightActiveLine(),
        EditorView.lineWrapping,
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        keymap.of([indentWithTab, ...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...completionKeymap]),
        languageComp.of(LANG_EXT.javascript()),
        themeComp.of(oneDark),
      ],
    }),
  });

  const output = el('output');
  const preview = el<HTMLIFrameElement>('preview');
  const runBtn = el<HTMLButtonElement>('run');
  let worker: Worker | null = null;

  const append = (type: 'log' | 'error', text: string): void => {
    const line = document.createElement('div');
    line.className = `out-line out-${type}`;
    line.textContent = (type === 'error' ? '\u2716 ' : '') + text;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
  };

  const appendTable = (columns: string[], rows: (string | null)[][]): void => {
    const table = document.createElement('table');
    table.className = 'out-table';
    const head = table.createTHead().insertRow();
    for (const name of columns) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = name;
      head.appendChild(th);
    }
    const body = table.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      for (const value of row) {
        const td = tr.insertCell();
        if (value === null) { td.className = 'cell-null'; td.textContent = 'NULL'; }
        else td.textContent = value;
      }
    }
    output.appendChild(table);
    output.scrollTop = output.scrollHeight;
  };

  const setRunning = (on: boolean): void => {
    document.body.dataset.running = String(on);
    runBtn.setAttribute('aria-busy', String(on));
  };

  const showPane = (which: 'output' | 'preview'): void => {
    output.hidden = which !== 'output';
    preview.hidden = which !== 'preview';
  };

  const stop = (): void => {
    if (worker) {
      worker.terminate(); // the kill switch that always works: the browser ends the worker, infinite loop and all
      worker = null;
    }
    setRunning(false);
  };

  let statusLine: HTMLElement | null = null;
  const setStatus = (text: string): void => {
    if (!text) { statusLine?.remove(); statusLine = null; return; }
    if (!statusLine) { statusLine = document.createElement('div'); statusLine.className = 'out-status'; output.appendChild(statusLine); }
    statusLine.textContent = text;
    output.scrollTop = output.scrollHeight;
  };

  const run = (): void => {
    const code = editor.state.doc.toString();
    if (lang !== 'html' && lang !== 'css') {
      stop();
      output.textContent = '';
      statusLine = null;
      showPane('output');
      // Each `new Worker(new URL('./literal', import.meta.url))` must stay inline and literal: that is the
      // exact shape Vite's worker plugin recognises to emit a same-origin chunk (worker-src 'self'). Build
      // the URL in a variable first and Vite falls back to inlining the raw .ts as a data: URL, which the CSP
      // then blocks — the bug this form exists to avoid.
      worker = lang === 'python'
        ? new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' })
        : lang === 'sql'
          ? new Worker(new URL('./sql.worker.ts', import.meta.url), { type: 'module' })
          : new Worker(new URL('./runner.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<RunnerMessage | PyMessage | SqlMessage>) => {
        const message = event.data;
        if (message.type === 'done') setRunning(false);
        else if (message.type === 'status') setStatus(message.text);
        else if (message.type === 'table') appendTable(message.columns, message.rows);
        else append(message.type, message.text);
      };
      worker.onerror = (event) => { append('error', event.message); setRunning(false); };
      setRunning(true);
      worker.postMessage({ code });
    } else {
      showPane('preview');
      preview.srcdoc = lang === 'html' ? code : CSS_HOST.replace('__CSS__', code);
    }
  };

  runBtn.addEventListener('click', run);
  el('stop').addEventListener('click', stop);
  window.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); run(); }
  });

  el<HTMLSelectElement>('lang').addEventListener('change', (event) => {
    stop();
    lang = (event.target as HTMLSelectElement).value as Lang;
    editor.dispatch({
      effects: languageComp.reconfigure(LANG_EXT[lang]()),
      changes: { from: 0, to: editor.state.doc.length, insert: STARTERS[lang] },
    });
    preview.srcdoc = '';
    showPane(lang === 'html' || lang === 'css' ? 'preview' : 'output');
  });

  const themeBtn = el('theme');
  themeBtn.addEventListener('click', () => {
    dark = !dark;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    editor.dispatch({ effects: themeComp.reconfigure(dark ? oneDark : []) });
    themeBtn.textContent = dark ? 'Dark' : 'Light';
    themeBtn.setAttribute('aria-pressed', String(dark));
  });
}

setup();
