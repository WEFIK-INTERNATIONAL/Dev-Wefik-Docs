// Keeps the page, the sandbox document and the runtime for offline use, the way the docs site does.
const NAME = 'spike'; const FILES = ['/', '/app.html', '/worker.txt', '/frame.html', '/files/sqlite/dist/sqlite3-bundler-friendly-CKJF5XEn.mjs', '/files/sqlite/dist/sqlite3.wasm', ...['pyodide.js', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'].map((f) => '/files/py314/' + f)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(clients.claim()));
self.addEventListener('fetch', (e) => e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit ?? fetch(e.request))));
