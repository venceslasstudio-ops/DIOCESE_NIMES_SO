import { defineConfig, devices } from '@playwright/test'

const CI = !!process.env.CI

// Si BASE_URL pointe vers un serveur distant (ex: URL preview Cloudflare),
// ne pas démarrer de webServer local — le smoke cible directement la preview.
const externalBase = process.env.PLAYWRIGHT_BASE_URL ?? process.env.BASE_URL
const isRemoteTarget =
  !!externalBase && !externalBase.includes('localhost') && !externalBase.includes('127.0.0.1')

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  workers: CI ? 1 : undefined,
  reporter: CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  timeout: 30_000,
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    actionTimeout: 5_000,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'Desktop Chrome', use: { ...devices['Desktop Chrome'] } },
    { name: 'Desktop WebKit', use: { ...devices['Desktop Safari'] } },
    { name: 'Desktop Firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 7'] } },
    { name: 'Mobile Safari', use: { ...devices['iPhone 14'] } },
    // Alias court utilisé par `pnpm smoke`
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: isRemoteTarget
    ? undefined
    : {
        command: CI ? 'pnpm start' : 'pnpm dev',
        url: 'http://localhost:3000',
        reuseExistingServer: !CI,
        timeout: 120_000,
        env: {
          VITEST: '0',
        },
      },
})
