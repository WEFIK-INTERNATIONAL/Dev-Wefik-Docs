import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { createStaticServer } from '../../tooling/src/serve.ts';
import { CONTENT } from './pages.ts';

test.use({ serviceWorkers: 'allow' });

/** Opens a page and waits until the service worker is in charge. */
async function install(page: Page, base = '', path = '/') {
  await page.goto(base + path);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }));
    }
  });
}

test('visited pages and search work with the network off, and say how old they are', async ({ page, context }) => {
  await install(page);
  for (const path of Object.values(CONTENT)) await page.goto(path);
  await context.setOffline(true);

  const today = new Date().toISOString().slice(0, 10);
  for (const path of Object.values(CONTENT)) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('#offline-notice')).toContainText(`saved on ${today}`);
    await expect(page.locator('.verification')).toBeVisible();
  }
  await page.goto('/search/?q=reduce');
  await expect(page.locator('a[data-result]').first()).toHaveAttribute('href', CONTENT.reference);

  await page.goto('/protocols/dns/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You are offline');
  await expect(page.locator('#offline-pages')).toContainText(CONTENT.reference);
});

test('a reader who arrives on a content page can reopen it, and search, with the network off', async ({ page, context }) => {
  await install(page, '', CONTENT.guide);
  await context.setOffline(true);
  await page.goto(CONTENT.guide);
  await expect(page.locator('main h1')).toContainText('cache headers');
  await expect(page.locator('#offline-notice')).toContainText('saved on');
  await page.keyboard.press('/');
  await page.keyboard.type('reduce');
  await expect(page.locator('#search-dialog a[data-result]').first()).toHaveAttribute('href', CONTENT.reference);
});

test('a full disk stops the saving, not the page', async ({ page, context }) => {
  await install(page);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Storage.overrideQuotaForOrigin', { origin: new URL(page.url()).origin, quotaSize: 1 });
  await page.goto(CONTENT.guide);
  await expect(page.locator('main h1')).toContainText('cache headers');
});

test('a page online carries no offline notice', async ({ page }) => {
  await install(page);
  await page.goto(CONTENT.reference);
  await page.goto(CONTENT.reference);
  await expect(page.locator('#offline-notice')).toBeEmpty();
});

test('the theme choice holds from page to page', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await install(page);
  await page.goto(CONTENT.reference);
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(page).toHaveURL(new RegExp(`${CONTENT.reference}$`));
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto(CONTENT.concept);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.goto('/theme/');
  await page.getByRole('button', { name: 'Use my system setting' }).click();
  await expect(page.locator('#theme-status')).toHaveText('Theme saved.');
  await page.goto(CONTENT.concept);
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /./);
});

test('the theme page never sends a reader to another site', async ({ page }) => {
  await install(page);
  await page.goto(`/theme/?set=dark&to=${encodeURIComponent('https://example.com/')}`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(new URL(page.url()).hostname).toBe('127.0.0.1');
});

test('a withdrawn page also disappears from devices that saved it', async ({ page, context }) => {
  const dist = mkdtempSync(join(tmpdir(), 'wefik-dist-'));
  cpSync('dist', dist, { recursive: true });
  const server: Server = createStaticServer(dist);
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    await install(page, base);
    await page.goto(base + CONTENT.reference);
    rmSync(join(dist, CONTENT.reference), { recursive: true });
    await page.goto(base + CONTENT.reference);
    await expect(page.locator('main h1')).toHaveText('Page not found');
    await context.setOffline(true);
    await page.goto(base + CONTENT.reference);
    await expect(page.locator('main h1')).toHaveText('You are offline');
  } finally {
    server.close();
    rmSync(dist, { recursive: true, force: true });
  }
});
