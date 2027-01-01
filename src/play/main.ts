/**
 * The playground shell (/play). Wires a CodeMirror 6 editor to a language picker, a theme toggle, and a
 * Run/Stop/Share set. JavaScript, Python and SQL run in killable Web Workers; HTML and CSS render in a
 * sandboxed iframe. No server and no account: code autosaves to this browser alone and shares through the
 * URL, and the language runtimes load from a CDN on first use. Loaded only on /play, never by a docs page
 * (ADR-0023).
 */
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { sql } from '@codemirror/lang-sql';
import { bracketMatching, defaultHighlightStyle, indentOnInput, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { cpp as cppMode } from '@codemirror/legacy-modes/mode/clike';
import { ruby as rubyMode } from '@codemirror/legacy-modes/mode/ruby';
import { Compartment, EditorState, type Extension } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { drawSelection, EditorView, highlightActiveLine, highlightActiveLineGutter, highlightSpecialChars, keymap, lineNumbers } from '@codemirror/view';
import { readShareHash, shareHash } from '../../tooling/src/lib/share.ts';
import type { CppMessage } from './cpp.worker.ts';
import type { PyMessage } from './python.worker.ts';
import type { RubyMessage } from './ruby.worker.ts';
import type { RunnerMessage } from './runner.worker.ts';
import type { SqlMessage } from './sql.worker.ts';

type Lang = 'javascript' | 'python' | 'ruby' | 'cpp' | 'sql' | 'html' | 'css';

const STARTERS: Record<Lang, string> = {
  javascript: `// JavaScript runs in a Web Worker. Try an infinite loop, then press Stop.\nconst squares = [1, 2, 3, 4].map((n) => n * n);\nconsole.log('squares:', squares);\n`,
  python: `# Python runs in your browser via Pyodide. The first run downloads it (~10 MB, once).\nsquares = [n * n for n in range(1, 5)]\nprint('squares:', squares)\n`,
  ruby: `# Ruby runs in your browser via ruby.wasm. The first run downloads it (~20 MB, once).\nsquares = [1, 2, 3, 4].map { |n| n * n }\nputs "squares: #{squares.inspect}"\n`,
  cpp: `// C++ compiles with Clang in your browser. The first run downloads the toolchain (~25 MB, once).\n// Exceptions (throw/try) are off here — compiled with -fno-exceptions.\n#include <iostream>\n\nint main() {\n  for (int n = 1; n <= 4; ++n) std::cout << n * n << " ";\n  std::cout << "\\n";\n}\n`,
  sql: `-- SQLite runs in your browser (sqlite-wasm). The first run downloads it (~1 MB, once).\nCREATE TABLE book (id INTEGER PRIMARY KEY, title TEXT, year INTEGER);\nINSERT INTO book (title, year) VALUES\n  ('The Art of Computer Programming', 1968),\n  ('Structure and Interpretation of Computer Programs', 1985),\n  ('The Mythical Man-Month', 1975);\n\nSELECT title, year FROM book ORDER BY year;\n`,
  html: `<!doctype html>\n<html>\n  <head>\n    <style>\n      body { font: 16px/1.6 system-ui; padding: 2rem; }\n      h1 { color: #0b63ce; }\n    </style>\n  </head>\n  <body>\n    <h1>Hello from the playground</h1>\n    <p>Edit the HTML and press Run.</p>\n  </body>\n</html>\n`,
  css: `/* Styles the sample markup in the preview. Press Run. */\nh1 { color: #5fa8ff; font-family: system-ui; }\np  { line-height: 1.7; }\nbutton { padding: 0.5rem 1rem; border-radius: 8px; }\n`,
};

const CSS_HOST = '<!doctype html><html><head><style>__CSS__</style></head><body>\n<h1>Heading</h1><p>A paragraph of sample text, styled by your CSS.</p>\n<button>A button</button>\n</body></html>';

const LANG_EXT: Record<Lang, () => Extension> = {
  javascript: () => javascript(),
  python: () => python(),
  ruby: () => StreamLanguage.define(rubyMode),
  cpp: () => StreamLanguage.define(cppMode),
  sql: () => sql(),
  html: () => html(),
  css: () => css(),
};

const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const SAVE_KEY = 'wefik-play';

/** Autosave and share stay on the reader's machine: localStorage only, never a server. */
function save(lang: Lang, code: string): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ lang, code }));
  } catch {
    /* storage blocked or full — the editor still works without it */
  }
}

/** What to open with: a shared link wins, then the reader's last autosave, then the JavaScript starter. */
function opening(): { lang: Lang; code: string } {
  const shared = readShareHash(location.hash);
  if (shared && shared.lang in STARTERS) {
    // Consume the link so a later reload shows the reader's own saved work again, not this shared snapshot.
    // Deliberately NOT autosaved: opening someone's link must never overwrite the reader's stored code — it
    // is saved only if they go on to edit it. (`window.` is required: `history` is CodeMirror's extension.)
    window.history.replaceState(null, '', location.pathname);
    return { lang: shared.lang as Lang, code: shared.code };
  }
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as { lang?: string; code?: string } | null;
    if (saved && typeof saved.code === 'string' && saved.lang && saved.lang in STARTERS) {
      return { lang: saved.lang as Lang, code: saved.code };
    }
  } catch {
    /* no storage, or corrupt — fall through to the starter */
  }
  return { lang: 'javascript', code: STARTERS.javascript };
}

function setup(): void {
  const languageComp = new Compartment();
  const themeComp = new Compartment();
  const start = opening();
  let lang: Lang = start.lang;
  let dark = true;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;

  const editor = new EditorView({
    parent: el('cm'),
    state: EditorState.create({
      doc: start.code,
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
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) return;
          const code = update.state.doc.toString();
          clearTimeout(saveTimer);
          saveTimer = setTimeout(() => save(lang, code), 400);
        }),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        keymap.of([indentWithTab, ...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...completionKeymap]),
        languageComp.of(LANG_EXT[start.lang]()),
        themeComp.of(oneDark),
      ],
    }),
  });

  const output = el('output');
  const preview = el<HTMLIFrameElement>('preview');
  const runBtn = el<HTMLButtonElement>('run');
  const status = el('play-status');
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
        : lang === 'ruby'
          ? new Worker(new URL('./ruby.worker.ts', import.meta.url), { type: 'module' })
          : lang === 'cpp'
            ? new Worker(new URL('./cpp.worker.ts', import.meta.url), { type: 'module' })
            : lang === 'sql'
              ? new Worker(new URL('./sql.worker.ts', import.meta.url), { type: 'module' })
              : new Worker(new URL('./runner.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<RunnerMessage | PyMessage | RubyMessage | CppMessage | SqlMessage>) => {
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
      // CSS mode styles a fixed template. Break any "</style" so a crafted snippet cannot close the <style>
      // element and inject markup — the iframe is sandboxed, but CSS should only style. "</style" is never
      // valid CSS, so this neutralises nothing legitimate. HTML mode runs the reader's markup as written.
      const styled = CSS_HOST.replace('__CSS__', code.replace(/<\/(style)/gi, '<\\/$1'));
      preview.srcdoc = lang === 'html' ? code : styled;
    }
  };

  runBtn.addEventListener('click', run);
  el('stop').addEventListener('click', stop);
  window.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); run(); }
  });

  const langSel = el<HTMLSelectElement>('lang');
  langSel.value = lang;
  showPane(lang === 'html' || lang === 'css' ? 'preview' : 'output');
  langSel.addEventListener('change', (event) => {
    stop();
    lang = (event.target as HTMLSelectElement).value as Lang;
    editor.dispatch({
      effects: languageComp.reconfigure(LANG_EXT[lang]()),
      changes: { from: 0, to: editor.state.doc.length, insert: STARTERS[lang] },
    });
    preview.srcdoc = '';
    showPane(lang === 'html' || lang === 'css' ? 'preview' : 'output');
  });

  const shareBtn = el<HTMLButtonElement>('share');
  shareBtn.addEventListener('click', async () => {
    const hash = shareHash(lang, editor.state.doc.toString());
    if (!hash) return;
    // Copy only. Deliberately no fallback that writes the hash into the URL: a stale `#…` left in the address
    // bar would, on a later reload, resurface this snapshot over the reader's newer autosaved edits.
    let copied = false;
    try {
      await navigator.clipboard.writeText(`${location.origin}${location.pathname}#${hash}`);
      copied = true;
    } catch {
      copied = false; // a non-secure context, or a browser that blocks the clipboard
    }
    status.textContent = copied ? 'Share link copied to the clipboard' : 'Could not copy — your browser blocked the clipboard';
    shareBtn.textContent = copied ? 'Copied' : 'Share';
    setTimeout(() => {
      shareBtn.textContent = 'Share';
      status.textContent = '';
    }, 1600);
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
