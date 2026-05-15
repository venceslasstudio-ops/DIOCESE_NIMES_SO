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
  // Story 9.10 : retries 2 -> 1 en CI, objectif 0 après stabilisation
  retries: CI ? 1 : 0,
  workers: CI ? 2 : undefined,
  reporter: CI
    ? [
        ['github'],
        ['html', { open: 'never' }],
        ['junit', { outputFile: 'reports/junit/results.xml' }],
      ]
    : [['list'], ['html', { open: 'never' }]],
  timeout: 30_000,
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    actionTimeout: CI ? 10_000 : 5_000,
    trace: 'on-first-retry',
    video: 'retain-on-failure',
    screenshot: 'on',
  },
  projects: [
    { name: 'setup', testMatch: /\.auth\/setup\.ts/, fullyParallel: false },
    {
      name: 'Desktop Chrome',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
    {
      name: 'Desktop WebKit',
      use: { ...devices['Desktop Safari'] },
      dependencies: ['setup'],
    },
    {
      name: 'Desktop Firefox',
      use: { ...devices['Desktop Firefox'] },
      dependencies: ['setup'],
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 7'] },
      dependencies: ['setup'],
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 14'] },
      dependencies: ['setup'],
    },
    {
      name: 'Mobile Low-End',
      use: {
        ...devices['Galaxy S5'],
        actionTimeout: 15_000,
        launchOptions: { args: ['--disable-features=NetworkService'] },
      },
      dependencies: ['setup'],
    },
    {
      name: 'Tablet',
      use: { ...devices['iPad (gen 7)'] },
      dependencies: ['setup'],
    },
    // Alias court utilisé par `pnpm smoke` et `@smoke` tag
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
  ],
  webServer: isRemoteTarget
    ? undefined
    : {
        // CI: build then start (production server) so tests hit the same
        // pipeline as prod. Local: dev server for hot reload.
        command: CI ? 'pnpm build && pnpm start' : 'pnpm dev',
        url: 'http://localhost:3000',
        reuseExistingServer: !CI,
        // 5 min lets `pnpm build && pnpm start` finish in CI.
        timeout: 300_000,
        env: {
          VITEST: '0',
        },
      },
})
