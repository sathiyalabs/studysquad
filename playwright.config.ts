import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:3001',
    trace: 'on-first-retry',
    launchOptions: {
      args: ['--enable-precise-memory-info'],
      // Use a local Chromium when the Playwright browser download isn't available.
      ...(process.env.PLAYWRIGHT_CHROMIUM_PATH
        ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
        : {}),
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `${process.platform === 'win32' ? 'npm.cmd' : 'npm'} run start -- -p 3001`,
    url: 'http://localhost:3001',
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      CAMPUS_SESSION_SECRET: '',
    },
  },
});
