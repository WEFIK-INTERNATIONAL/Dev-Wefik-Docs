import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ALL, CONTENT } from './pages.ts';

/** Legacy mode skips the extra page axe opens to reach cross-origin frames. This site has no frames. */
const scan = async (page: Page) => (await new AxeBuilder({ page }).setLegacyMode().analyze()).violations;

for (const colorScheme of ['light', 'dark'] as const) {
  for (const [name, path] of Object.entries(ALL)) {
    test(`axe finds nothing on ${name}, ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      expect((await scan(page)).map((v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
    });
  }
}

test('axe finds nothing with the search dialog open on a page', async ({ page }) => {
  await page.goto(CONTENT.reference);
  await page.keyboard.press('/');
  await page.keyboard.type('reduce');
  await expect(page.locator('#search-dialog a[data-result]').first()).toBeVisible();
  expect((await scan(page)).map((v) => v.id)).toEqual([]);
});

test('axe finds nothing with search results open', async ({ page }) => {
  await page.goto('/search/?q=reduce');
  await expect(page.locator('a[data-result]').first()).toBeVisible();
  expect((await scan(page)).map((v) => v.id)).toEqual([]);
});
