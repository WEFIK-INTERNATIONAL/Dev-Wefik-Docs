import { expect, test } from '@playwright/test';
import { CONTENT } from './pages.ts';

test('the skip link comes first and leads past the navigation', async ({ page }) => {
  await page.goto(CONTENT.reference);
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await expect(page.locator('.skip-link')).toBeInViewport();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('main'))).toBe(true);
});

test('every stop on a page shows where the focus is, and the end is reachable', async ({ page }) => {
  await page.goto(CONTENT.reference);
  const seen = new Set<string>();
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const el = document.activeElement!;
      if (el === document.body) return null;
      return { label: el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 40), visible: getComputedStyle(el).boxShadow !== 'none', last: !!el.closest('.site-footer') };
    });
    if (!stop) break;
    expect(stop.visible, `focus on "${stop.label}"`).toBe(true);
    seen.add(stop.last ? 'footer' : 'body');
  }
  expect([...seen].sort()).toEqual(['body', 'footer']);
});

test('the small-screen menu opens, closes with Escape and gives the focus back', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto(CONTENT.reference);
  const button = page.getByRole('button', { name: 'Menu' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#site-menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#site-menu')).toBeHidden();
  await expect(button).toBeFocused();
});

test('the search dialog works from the keyboard alone', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('/');
  const dialog = page.locator('#search-dialog');
  await expect(dialog).toBeVisible();
  const box = dialog.getByRole('searchbox');
  await expect(box).toBeFocused();
  await page.keyboard.type('reduce');
  await expect(dialog.locator('a[data-result]').first()).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(dialog.locator('a[data-result]').first()).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(box).toBeFocused();
  // A modal dialog keeps the focus: tabbing never reaches the page behind it.
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest('dialog'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('Escape closes the search dialog at once, with a query in the box', async ({ page }) => {
  await page.goto(CONTENT.reference);
  await page.keyboard.press('/');
  await page.keyboard.type('reduce');
  await expect(page.locator('#search-dialog a[data-result]').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#search-dialog')).toBeHidden();
});

test('closing the dialog returns the focus to what opened it', async ({ page }) => {
  await page.goto('/');
  const button = page.locator('.site-search button');
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#search-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
});

test('single-key shortcuts can be turned off, and on again', async ({ page }) => {
  const press = async () => {
    await page.goto(CONTENT.reference);
    for (const key of ['/', 'k', 'g', 'd']) await page.keyboard.press(key);
  };
  await page.goto('/accessibility/');
  await page.getByRole('checkbox', { name: 'Use /, k and g d' }).uncheck();
  await press();
  await expect(page.locator('#search-dialog')).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`${CONTENT.reference}$`));
  await page.goto('/accessibility/');
  await page.getByRole('checkbox').check();
  await page.goto(CONTENT.reference);
  await page.keyboard.press('g');
  await page.keyboard.press('d');
  await expect(page).toHaveURL(/\/languages\/$/);
});

test('where the browser blocks storage, single keys are off, and the pages that use storage say so', async ({ page }) => {
  await page.addInitScript(() => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    Object.defineProperty(window, 'localStorage', { get: blocked });
    CacheStorage.prototype.open = () => Promise.reject(new DOMException('blocked', 'SecurityError'));
  });
  await page.goto('/accessibility/');
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  await expect(page.getByRole('checkbox')).toBeDisabled();
  await page.goto(CONTENT.reference);
  await page.keyboard.press('/');
  await expect(page.locator('#search-dialog')).toBeHidden();
  await page.locator('.site-search button').click();
  await expect(page.locator('#search-dialog')).toBeVisible();
  await page.goto('/offline/');
  await expect(page.locator('#offline-intro')).toHaveText(/^No pages are saved yet/);
});

test('a reader who leaves before the search code has arrived gets where they are going', async ({ page }) => {
  // Never answered, like a request on a slow network. Firefox and Safari cancel it when the reader leaves.
  await page.route('**/_astro/StartSearch*', () => {});
  await page.goto(CONTENT.reference);
  await page.keyboard.press('/');
  await page.getByRole('button', { name: 'Close' }).click();
  await page.locator('header a').first().click();
  await expect(page).toHaveURL('/');
});

test('search says so when its code cannot be loaded, and Enter still leads to the search page', async ({ page }) => {
  await page.route('**/_astro/StartSearch*', (route) => route.abort());
  await page.goto(CONTENT.reference);
  await page.keyboard.press('/');
  await expect(page.getByRole('status')).toHaveText(/could not load/);
  await page.keyboard.type('reduce');
  await page.keyboard.press('Escape');
  await expect(page.locator('#search-dialog')).toBeHidden();
  await page.keyboard.press('/');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/search/?q=reduce');
});

test('shortcuts stay out of the way while typing', async ({ page }) => {
  await page.goto('/');
  await page.locator('#site-search').focus();
  await page.keyboard.type('k/8s');
  await expect(page.locator('#site-search')).toHaveValue('k/8s');
  await expect(page.locator('#search-dialog')).toBeHidden();
});
