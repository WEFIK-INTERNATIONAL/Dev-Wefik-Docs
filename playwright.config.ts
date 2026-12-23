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
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    // Contributors use the Chrome they have. CI installs Playwright's own Chromium.
    channel: process.env.CI ? undefined : 'chrome',
    serviceWorkers: 'block',
  },
  webServer: {
    command: `pnpm wefik serve --port=${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
});
