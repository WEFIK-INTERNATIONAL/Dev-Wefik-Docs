/*
 * Service worker. src/integration.ts fills in the __PLACEHOLDERS__ and writes it to dist/sw.js.
 *
 * Pages are fetched from the network first and from the cache only when that fails. A reference must
 * not show an old page while a corrected one is available, and a withdrawn page must disappear from
 * readers' devices, so a 404 or 410 also deletes the saved copy.
 *
 * Content pages carry no JavaScript. The two things they still need, the chosen theme and the
 * "you are offline" notice, are written into the HTML here on its way to the browser.
 */
const SHELL = 'shell-__VERSION__';
const PAGES = 'pages';
const PREFS = 'prefs';
const PRECACHE = __PRECACHE__;
const NOTICE = __NOTICE__;
const SAVED_ON = 'x-saved-on';
const MAX_PAGES = 200;
const PATIENCE_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith('shell-') && name !== SHELL) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate') event.respondWith(servePage(event, url));
  else if (PRECACHE.includes(url.pathname) || url.pathname.startsWith('/_astro/')) {
    event.respondWith(serveAsset(request));
  }
});

/** Files in the shell belong to one build, and /_astro/ names contain a hash, so neither can go stale. */
async function serveAsset(request) {
  const shell = await caches.open(SHELL);
  const saved = await shell.match(request, { ignoreSearch: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) await shell.put(request, response.clone());
  return response;
}

async function servePage(event, url) {
  const pages = await caches.open(PAGES);
  const key = url.pathname;
  const network = fetch(event.request).then(async (response) => {
    if (response.status === 404 || response.status === 410) await pages.delete(key);
    else if (response.ok && isHtml(response)) await savePage(pages, key, response.clone());
    return response;
  });
  event.waitUntil(network.catch(() => {}));

  const saved = (await pages.match(key)) ?? (await caches.match(key));
  try {
    return await dress(await (saved ? Promise.race([network, giveUp()]) : network));
  } catch {
    if (saved) return dress(saved, saved.headers.get(SAVED_ON) ?? '');
    return dress(await caches.match('/offline/'));
  }
}

const isHtml = (response) => /^text\/html/.test(response.headers.get('content-type') ?? '');
const giveUp = () => new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), PATIENCE_MS));

async function savePage(pages, key, response) {
  const headers = new Headers(response.headers);
  headers.set(SAVED_ON, new Date().toISOString().slice(0, 10));
  // Deleting first moves the page to the end, which makes the oldest entry the least recently read.
  await pages.delete(key);
  await pages.put(key, new Response(await response.blob(), { headers }));
  for (const old of (await pages.keys()).slice(0, -MAX_PAGES)) await pages.delete(old);
}

/** `savedOn` is set when a saved copy stands in for the network. */
async function dress(response, savedOn) {
  // Redirects arrive opaque and must be passed on untouched.
  if (response.type === 'opaqueredirect' || !isHtml(response)) return response;
  const theme = await (await (await caches.open(PREFS)).match('/theme'))?.text();
  if (!theme && savedOn === undefined) return response;
  let html = await response.text();
  if (theme === 'light' || theme === 'dark') html = html.replace('<html ', `<html data-theme="${theme}" `);
  if (savedOn) {
    html = html.replace('<div id="offline-notice"></div>', `<p id="offline-notice" role="status">${NOTICE.replace('{date}', savedOn)}</p>`);
  }
  const headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}
