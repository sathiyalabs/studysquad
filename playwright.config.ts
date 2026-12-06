import { randomBytes } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:3001',
    trace: 'on-first-retry',
    launchOptions: {
      args: ['--enable-precise-memory-info'],
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm.cmd run start -- -p 3001',
    url: 'http://localhost:3001',
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      CAMPUS_SESSION_SECRET: randomBytes(32).toString('base64url'),
      LOCAL_OTP_TEST_MODE: 'true',
    },
  },
});
