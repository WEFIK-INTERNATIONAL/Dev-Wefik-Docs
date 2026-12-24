import { defineConfig } from '@playwright/test';

const PORT = 4322;

/** Browser tests against dist/, which must be a preview build: `pnpm build:preview`. */
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // More than this and accessibility scans time out on an ordinary laptop.
  workers: process.env.CI ? 4 : 5,
  reporter: 'list',
  // These tests check what happens, not how fast. A loaded CI machine may need more than the default 5 seconds.
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    serviceWorkers: 'block',
  },
  // Contributors use the Chrome they have. CI runs the engines of Chrome, Firefox and Safari, one per job.
  projects: process.env.CI
    ? (['chromium', 'firefox', 'webkit'] as const).map((browserName) => ({ name: browserName, use: { browserName } }))
    : [{ name: 'chrome', use: { channel: 'chrome' } }],
  webServer: {
    command: `pnpm wefik serve --port=${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
});
