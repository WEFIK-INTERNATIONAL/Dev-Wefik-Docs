import { gzipSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';
import { COMMON } from '../../tooling/src/budget.ts';
import { CONTENT } from './pages.ts';

/**
 * The lookup task set. Each query names exactly one page, so it tests retrieval, not a ranking opinion
 * between equally-matching pages. A term that several languages share (reduce, map, filter, …) is NOT a
 * lookup — adding a language would change the winner; that case is the ambiguity invariant below.
 */
const LOOKUPS: [string, string][] = [
  ['Array.prototype.reduce', CONTENT.reference],
  ['Array.prototype.reduce()', CONTENT.reference],
  ['sum an array', CONTENT.recipe],
  ['how do I sum an array', CONTENT.recipe],
  ['Cache-Control', CONTENT.concept],
  ['no-cache', CONTENT.concept],
  ['cache headers static assets', CONTENT.guide],
  ['how to set cache headers', CONTENT.guide],
  // Python-only names: each can only mean one page, and lands on its own reference page — the explainer —
  // over the module cheatsheet that merely lists it (ADR-0005, "explain a term above pages that use it").
  ['defaultdict', '/languages/python/stdlib/collections/defaultdict/'],
  ['namedtuple', '/languages/python/stdlib/collections/namedtuple/'],
  ['OrderedDict', '/languages/python/stdlib/collections/ordereddict/'],
  ['count words python', CONTENT.tutorial],
];

const first = (page: Page) => page.locator('a[data-result]').first();

for (const [query, url] of LOOKUPS) {
  test(`"${query}" finds ${url} first`, async ({ page }) => {
    await page.goto(`/search/?q=${encodeURIComponent(query)}`);
    await expect(first(page)).toHaveAttribute('href', url);
  });
}

// A bare term that names an entity in more than one language must surface every one of them, never an
// arbitrary winner. Which ranks first is a product decision (ADR-0019, proposed); this invariant holds
// whichever way that lands, and keeps holding as more languages add a `reduce`.
const SHARED: Record<string, string[]> = {
  reduce: ['/languages/javascript/builtins/array/reduce/', '/languages/python/stdlib/functools/reduce/'],
};
for (const [query, urls] of Object.entries(SHARED)) {
  test(`"${query}" returns every language's entity, not one arbitrary winner`, async ({ page }) => {
    await page.goto(`/search/?q=${encodeURIComponent(query)}`);
    for (const url of urls) await expect(page.locator(`a[data-result][href="${url}"]`)).toBeVisible();
  });
}

for (const [symbol, name, target] of [
  ['=>', 'arrow function', '/languages/javascript/syntax/'],
  ['?.', 'optional chaining', '/languages/javascript/syntax/'],
] as const) {
  test(`the operator ${symbol} resolves to its entity`, async ({ page }) => {
    await page.goto(`/search/?q=${encodeURIComponent(symbol)}`);
    await expect(first(page)).toContainText(`${symbol} ${name}`);
    await expect(first(page)).toHaveAttribute('href', target);
  });
}

test('an operator with no entity still says what it is and where it is used', async ({ page }) => {
  await page.goto(`/search/?q=${encodeURIComponent('::')}`);
  const entry = page.locator('.results li').first();
  await expect(entry).toContainText(':: scope resolution');
  await expect(entry).toContainText('C++, Rust, PHP, Java · also called path separator');
});

test('a search with no result offers ways on', async ({ page }) => {
  await page.goto('/search/?q=zzxxqq');
  await expect(page.getByRole('status')).toHaveText('No results');
  await expect(page.getByRole('main').getByRole('link', { name: 'Languages' })).toBeVisible();
  // The request link opens an email whose subject carries the searched term (now "Page request: <query>").
  await expect(page.getByRole('link', { name: 'Request this page' })).toHaveAttribute('href', /^mailto:.*subject=.*zzxxqq/);
});

test('Enter without a result leads to the search page, and does nothing in an empty box', async ({ page }) => {
  await page.goto(CONTENT.concept);
  let left = 0;
  page.on('request', (request) => void (left += Number(request.isNavigationRequest())));
  await page.keyboard.press('/');
  const box = page.locator('#search-dialog input');
  const status = page.getByRole('status');
  await box.fill('zzxxqq');
  await expect(status).not.toBeEmpty();
  await box.fill('');
  await expect(status).toBeEmpty();
  await box.press('Enter');
  await box.fill('zzxxqq');
  await expect(status).not.toBeEmpty();
  expect(left).toBe(0);
  await box.press('Enter');
  await expect(page).toHaveURL('/search/?q=zzxxqq');
});

test('search does not wait for the screen, which a slow device repaints late', async ({ page }) => {
  await page.goto(CONTENT.concept);
  // From here on no frame is ever drawn, as far as the page can tell.
  await page.evaluate(() => void (window.requestAnimationFrame = () => 0));
  await page.keyboard.press('/');
  await page.keyboard.type('Array.prototype.reduce');
  await expect(page.locator('#search-dialog a[data-result]').first()).toHaveAttribute('href', CONTENT.reference);
});

test('search recovers when its engine could not be loaded the first time', async ({ page }) => {
  await page.route('**/pagefind/**', (route) => route.abort());
  await page.goto(CONTENT.concept);
  await page.keyboard.press('/');
  await page.keyboard.type('Array.prototype.redu');
  await expect(page.getByRole('status')).toHaveText(/could not load/);
  await page.unroute('**/pagefind/**');
  await page.keyboard.type('ce');
  await expect(page.locator('#search-dialog a[data-result]').first()).toHaveAttribute('href', CONTENT.reference);
});

test('filters narrow the results', async ({ page }) => {
  await page.goto('/search/?q=reduce');
  await expect(page.locator('a[data-result]')).not.toHaveCount(1);
  await page.getByLabel('Type').selectOption('recipe');
  await expect(first(page)).toHaveAttribute('href', CONTENT.recipe);
  await expect(page.locator('a[data-result]')).toHaveCount(1);
});

test('a query typed in the header box leads to the results page', async ({ page }) => {
  await page.goto(CONTENT.concept);
  await page.locator('#site-search').fill('Array.prototype.reduce');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/search\/\?q=Array\.prototype\.reduce$/);
  await expect(first(page)).toHaveAttribute('href', CONTENT.reference);
});

test('all the script a search really loads fits the budget', async ({ page }) => {
  let bytes = 0;
  const bodies: Promise<void>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() !== 'script') return;
    bodies.push(response.body().then((body) => void (bytes += gzipSync(body, { level: 9 }).length)));
  });
  await page.goto('/search/?q=reduce');
  await expect(first(page)).toBeVisible();
  await Promise.all(bodies);
  const inline = await page.locator('script:not([src])').allTextContents();
  bytes += gzipSync(inline.join('')).length;
  expect(bytes).toBeGreaterThan(5000);
  expect(bytes).toBeLessThanOrEqual(COMMON.allJs);
});
