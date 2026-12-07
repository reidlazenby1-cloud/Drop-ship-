import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests run against a local stack: `npm run db:start`, `npm run dev`, then `npm run test:e2e`.
 * They create real accounts through Supabase Auth and read sign-in codes from the local Mailpit inbox.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    trace: 'off',
    ...devices['Pixel 7'],
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {},
  },
})
