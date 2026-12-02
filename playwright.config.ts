import { defineConfig, devices } from '@playwright/test';

/**
 * Enterprise CRM End-to-End Automation Testing Configuration
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1, // Single worker avoids cold-compilation race conditions on Next.js dev server
  timeout: 90 * 1000,
  expect: {
    timeout: 20 * 1000,
  },
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [
    ['html', { open: 'never' }],
    ['list']
  ],
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:3333',
    navigationTimeout: 90 * 1000,
    actionTimeout: 20 * 1000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: {
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        },
      },
    },
  ],
  webServer: process.env.BASE_URL ? undefined : {
    command: 'node ./node_modules/next/dist/bin/next dev -p 3333 -H 127.0.0.1',
    url: 'http://127.0.0.1:3333',
    reuseExistingServer: true,
    timeout: 120 * 1000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
