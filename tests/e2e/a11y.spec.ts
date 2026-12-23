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

test('a diagram is one image, and every stop has a name', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium shows its accessibility tree');
  const exposed = async (path: string) => {
    await page.goto(path);
    const { nodes } = await (await page.context().newCDPSession(page)).send('Accessibility.getFullAXTree');
    return nodes.filter((node) => !node.ignored);
  };
  const images = (await exposed(CONTENT.concept)).filter((node) => node.role?.value === 'image');
  expect(images.map((node) => node.name?.value)).toEqual([expect.stringMatching(/^A decision in three stages/)]);
  await exposed(CONTENT.reference);
  const unnamed = await page.locator('pre[tabindex]:not([aria-label])').count();
  expect(unnamed).toBe(0);
});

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
