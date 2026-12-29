import { expect, test } from '@playwright/test';
import { ALL, CONTENT } from './pages.ts';

/** What each type's reader came for. It must be on the first screen of a 1366×768 laptop. */
const ANSWER: Record<keyof typeof CONTENT, string> = {
  reference: '.signature',
  concept: '.prose > p:first-child',
  guide: '.prose > p:first-child',
  tutorial: '.prose h2',
  recipe: '.example .code',
  cheatsheet: '.card tbody tr:nth-child(5)',
};
for (const [type, path] of Object.entries(CONTENT)) {
  test(`the answer and the verification state are above the fold on a ${type} page`, async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto(path);
    for (const selector of ['.verification', ANSWER[type as keyof typeof CONTENT]]) {
      const box = (await page.locator(selector).first().boundingBox())!;
      expect(box.y + box.height, selector).toBeLessThanOrEqual(768);
    }
  });

  test(`a ${type} page prints with its sources and verification, and without navigation`, async ({ page }) => {
    await page.goto(path);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.verification')).toBeVisible();
    await expect(page.locator('.sources')).toBeVisible();
    await expect(page.locator('.site-header')).toBeHidden();
    await expect(page.locator('.menu')).toBeHidden();
  });
}

for (const [type, path] of Object.entries(CONTENT)) {
  test(`a ${type} page loads no script file until the reader opens search`, async ({ page }) => {
    const files: string[] = [];
    page.on('request', (request) => request.resourceType() === 'script' && files.push(request.url()));
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(files).toEqual([]);
    // Typed at once, before the code can have arrived.
    await page.keyboard.press('/');
    await page.keyboard.type('Array.prototype.reduce');
    await expect(page.locator('#search-dialog a[data-result]').first()).toHaveAttribute('href', CONTENT.reference);
    expect(files.length).toBeGreaterThan(0);
  });
}

/** The spacing a reader may impose under WCAG 1.4.12. */
const SPACING = '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-bottom: 2em !important }';
for (const [name, path] of Object.entries(ALL)) {
  test(`${name} reflows at 320 pixels, which is 400% zoom, and with wider text spacing`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    await page.goto(path);
    const width = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await width()).toBeLessThanOrEqual(320);
    await page.addStyleTag({ content: SPACING }).catch(() => {});
    expect(await width()).toBeLessThanOrEqual(320);
  });

  test(`${name} breaks no content security rule and logs no error`, async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
    page.on('pageerror', (error) => problems.push(error.message));
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    // The address that does not exist answers 404, and Chrome logs that.
    expect(problems.filter((p) => !(name === 'notFound' && p.includes('404')))).toEqual([]);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 375, height: 700 } });

  test('content, compatibility and navigation all work', async ({ page }) => {
    await page.goto(CONTENT.reference);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Array.prototype.reduce()');
    await expect(page.getByRole('table', { name: 'Browsers' })).toContainText('Since 3');
    const menu = page.locator('#site-menu');
    await expect(menu).toBeHidden();
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(menu).toBeVisible();
    await menu.getByRole('link', { name: 'Sum the numbers in an array' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sum the numbers in an array');
  });
});

test('raw Markdown carries its verification state in its own frontmatter', async ({ request }) => {
  // These were X-Wefik-* response headers, one _headers rule per page, which capped the site at ~95
  // published pages on a host that applies 100 (ADR-0018). They are read from the frontmatter now, so
  // they survive the file being saved and still answer when the reader is offline.
  const response = await request.get(`${CONTENT.reference.slice(0, -1)}.md`);
  expect(response.headers()['content-type']).toBe('text/markdown; charset=utf-8');
  // Not indexed, so the markdown never competes with its own HTML page as a duplicate. A preview build
  // sets this on every path already, so assert it is present rather than that it was set exactly once.
  expect(response.headers()['x-robots-tag']).toContain('noindex');
  const body = await response.text();
  expect(body).toMatch(/^---\n/);
  expect(body).toMatch(/^schema_version: "1\.0\.0"$/m);
  expect(body).toMatch(/^confidence: unverified$/m);
  // Absent rather than empty while nobody has verified the page.
  expect(body).toMatch(/^last_verified: null$/m);
});
