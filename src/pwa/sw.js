/*
 * Service worker. src/integration.ts fills in the __PLACEHOLDERS__ and writes it to dist/sw.js.
 *
 * Pages are fetched from the network first and from the cache only when that fails. A reference must
 * not show an old page while a corrected one is available, and a withdrawn page must disappear from
 * readers' devices, so a 404 or 410 also deletes the saved copy.
 *
 * The chosen theme and the "you are offline" notice are written into the HTML here on its way to the
 * browser, so pages need no script for either and never flash the wrong theme.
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
    (async () => {
      const shell = await caches.open(SHELL);
      await shell.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })));
      // The page the reader arrived on was loaded without this worker, so it is not saved yet.
      for (const { url } of await self.clients.matchAll({ includeUncontrolled: true })) {
        await fetch(url).then((response) => remember(new URL(url).pathname, response)).catch(() => {});
      }
      await self.skipWaiting();
    })(),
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
  else if (PRECACHE.includes(url.pathname) || url.pathname.startsWith('/_astro/') || url.pathname.startsWith('/pagefind/')) {
    event.respondWith(serveAsset(event));
  }
});

/**
 * Shell files belong to one build and /_astro/ names carry a hash. Pagefind index and fragment files
 * are not precached; they are cached here on first fetch into the same versioned shell, so searching
 * online makes those results available offline and a new build clears them. None can go stale.
 */
async function serveAsset(event) {
  const { request } = event;
  const shell = await caches.open(SHELL);
  const saved = await shell.match(request, { ignoreSearch: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) event.waitUntil(shell.put(request, response.clone()).catch(() => {}));
  return response;
}

async function servePage(event, url) {
  const key = url.pathname;
  const network = fetch(event.request);
  // On its own, as for assets above, so that a full disk stops the saving and not the page.
  event.waitUntil(network.then((response) => remember(key, response.clone())).catch(() => {}));

  const saved = (await (await caches.open(PAGES)).match(key)) ?? (await caches.match(key));
  try {
    return await dress(await (saved ? Promise.race([network, giveUp()]) : network));
  } catch {
    if (saved) return dress(saved, saved.headers.get(SAVED_ON) ?? '');
    return dress(await caches.match('/offline/'));
  }
}

const isHtml = (response) => /^text\/html/.test(response.headers.get('content-type') ?? '');
const giveUp = () => new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), PATIENCE_MS));

/** Saves a page that arrived, and forgets one that is gone. */
async function remember(key, response) {
  const pages = await caches.open(PAGES);
  if (response.status === 404 || response.status === 410) return pages.delete(key);
  if (!response.ok || !isHtml(response)) return;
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
