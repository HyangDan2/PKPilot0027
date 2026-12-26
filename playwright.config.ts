import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PK27_PORT || 4179);
const BASE = process.env.PK27_BASE || `http://127.0.0.1:${PORT}/`;

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: '.playwright-artifacts',
  timeout: 240_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: BASE,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    acceptDownloads: true,
    launchOptions: {
      executablePath: process.env.PW_CHROMIUM || undefined,
      args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--renderer-process-limit=2'],
    },
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: ['**/u06-mobile.spec.ts', '**/u13-mobile-*.spec.ts'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      testMatch: ['**/u06-mobile.spec.ts', '**/u13-mobile-*.spec.ts'],
      use: { ...devices['iPhone 13'], browserName: 'chromium', viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: process.env.PK27_BASE
    ? undefined
    : {
        command: `npm run preview -- --port ${PORT} --strictPort`,
        url: BASE,
        reuseExistingServer: true,
        timeout: 60_000,
      },
});
