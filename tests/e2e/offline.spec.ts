import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test as base, type Page } from '@playwright/test';
import { createStaticServer } from '../../tooling/src/serve.ts';
import { CONTENT } from './pages.ts';

interface Site {
  /** A copy of dist/ that the test may change. */
  dist: string;
  url: (path: string) => string;
  /**
   * Takes the network away by stopping the server. Playwright can also declare a page offline, but in
   * Firefox that does not reach the service worker, which goes on fetching.
   */
  stop: () => void;
}
const test = base.extend<{ site: Site }>({
  site: async ({ browserName: _ }, use) => {
    const dist = mkdtempSync(join(tmpdir(), 'wefik-dist-'));
    cpSync('dist', dist, { recursive: true });
    const server = createStaticServer(dist);
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const { port } = server.address() as AddressInfo;
    const stop = () => {
      server.close();
      server.closeAllConnections();
    };
    await use({ dist, url: (path) => `http://127.0.0.1:${port}${path}`, stop });
    stop();
    rmSync(dist, { recursive: true });
  },
});
test.use({ serviceWorkers: 'allow' });

/** Opens a page and waits until the service worker is in charge. */
async function install(page: Page, url: string) {
  await page.goto(url);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }));
    }
  });
}

test('visited pages and searches made online work with the network off, and say how old they are', async ({ page, site }) => {
  await install(page, site.url('/'));
  for (const path of Object.values(CONTENT)) await page.goto(site.url(path));
  // Progressive offline search: a query run online caches its index and fragments for later, offline use.
  await page.goto(site.url('/search/?q=reduce'));
  await expect(page.locator('a[data-result]').first()).toBeVisible();
  site.stop();

  const today = new Date().toISOString().slice(0, 10);
  for (const path of Object.values(CONTENT)) {
    await page.goto(site.url(path));
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('#offline-notice')).toContainText(`saved on ${today}`);
    await expect(page.locator('.verification')).toBeVisible();
  }
  await page.goto(site.url('/search/?q=reduce'));
  await expect(page.locator(`a[data-result][href="${CONTENT.reference}"]`)).toBeVisible();

  await page.goto(site.url('/protocols/dns/'));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You are offline');
  await expect(page.locator('#offline-pages')).toContainText(CONTENT.reference);
});

test('a reader who arrives on a content page can reopen it, and search, with the network off', async ({ page, site }) => {
  await install(page, site.url(CONTENT.guide));
  // Warm the index online so the same search resolves offline (progressive caching).
  await page.goto(site.url('/search/?q=reduce'));
  await expect(page.locator('a[data-result]').first()).toBeVisible();
  await page.goto(site.url(CONTENT.guide));
  site.stop();
  await page.goto(site.url(CONTENT.guide));
  await expect(page.locator('main h1')).toContainText('cache headers');
  await expect(page.locator('#offline-notice')).toContainText('saved on');
  await page.keyboard.press('/');
  await page.keyboard.type('reduce');
  await expect(page.locator(`#search-dialog a[data-result][href="${CONTENT.reference}"]`)).toBeVisible();
});

test('an offline search never run online degrades gracefully instead of crashing', async ({ page, site }) => {
  await install(page, site.url('/'));
  site.stop();
  // Nothing was searched online, so the index was never cached. The page still renders from the shell
  // and reports its status (no results or a failure) rather than throwing.
  await page.goto(site.url('/search/?q=reduce'));
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.locator('.search-status')).not.toBeEmpty();
});

test('a full disk stops the saving, not the page', async ({ page, context, site, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can be told that its disk is full');
  await install(page, site.url('/'));
  const cdp = await context.newCDPSession(page);
  await cdp.send('Storage.overrideQuotaForOrigin', { origin: new URL(page.url()).origin, quotaSize: 1 });
  await page.goto(site.url(CONTENT.guide));
  await expect(page.locator('main h1')).toContainText('cache headers');
});

test('a page online carries no offline notice', async ({ page, site }) => {
  await install(page, site.url('/'));
  await page.goto(site.url(CONTENT.reference));
  await page.goto(site.url(CONTENT.reference));
  await expect(page.locator('#offline-notice')).toBeEmpty();
});

test('the theme choice holds from page to page', async ({ page, site }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await install(page, site.url('/'));
  await page.goto(site.url(CONTENT.reference));
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(page).toHaveURL(new RegExp(`${CONTENT.reference}$`));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto(site.url(CONTENT.concept));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.goto(site.url('/theme/'));
  await page.getByRole('button', { name: 'Use my system setting' }).click();
  await expect(page.locator('#theme-status')).toHaveText('Theme saved.');
  await page.goto(site.url(CONTENT.concept));
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /./);
});

test('the theme page never sends a reader to another site', async ({ page, site }) => {
  await install(page, site.url('/'));
  await page.goto(site.url(`/theme/?set=dark&to=${encodeURIComponent('https://example.com/')}`));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(new URL(page.url()).hostname).toBe('127.0.0.1');
});

test('a withdrawn page also disappears from devices that saved it', async ({ page, site }) => {
  await install(page, site.url('/'));
  await page.goto(site.url(CONTENT.reference));
  rmSync(join(site.dist, CONTENT.reference), { recursive: true });
  await page.goto(site.url(CONTENT.reference));
  await expect(page.locator('main h1')).toHaveText('Page not found');
  site.stop();
  await page.goto(site.url(CONTENT.reference));
  await expect(page.locator('main h1')).toHaveText('You are offline');
});
