import { defineConfig } from '@playwright/test'

// CHROMIUM_PATH runs the tests in a browser you already have, instead of Playwright's own download.
const executablePath = process.env.CHROMIUM_PATH

export default defineConfig({
  testDir: 'tests/browser',
  outputDir: 'shots',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 20_000,
  expect: { timeout: 6000 },
  reporter: 'list',
  use: {
    viewport: { width: 390, height: 844 },
    actionTimeout: 6000,
    screenshot: 'only-on-failure',
    launchOptions: executablePath ? { executablePath } : {},
  },
})
