/**
 * playwright.visual.config.ts
 *
 * Configuration dédiée aux tests de régression visuelle canvas ↔ routes réelles.
 * Usage : pnpm exec playwright test --config=playwright.visual.config.ts
 */
import { defineConfig, devices } from '@playwright/test'

const CI = !!process.env.CI

const externalBase = process.env.PLAYWRIGHT_BASE_URL ?? process.env.BASE_URL
const isRemoteTarget =
  !!externalBase && !externalBase.includes('localhost') && !externalBase.includes('127.0.0.1')

export default defineConfig({
  testDir: './tests/visual',
  fullyParallel: false,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: 1,
  reporter: CI
    ? [['github'], ['html', { open: 'never', outputFolder: 'playwright-report-visual' }]]
    : [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-visual' }]],
  timeout: 60_000,
  snapshotPathTemplate: 'tests/visual/__snapshots__/{testName}/{arg}{ext}',
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    actionTimeout: CI ? 15_000 : 10_000,
    trace: 'retain-on-failure',
    video: 'off',
    screenshot: 'off',
  },
  projects: [
    {
      name: 'Mobile Safari',
      use: {
        ...devices['iPhone 14'],
      },
    },
    {
      name: 'chromium',
      use: {
        ...devices['Pixel 7'],
      },
    },
  ],
  webServer: isRemoteTarget
    ? undefined
    : {
        command: CI ? 'pnpm start' : 'pnpm dev',
        url: 'http://localhost:3000',
        // reuseExistingServer: always true en local — on cible le dev server déjà lancé.
        // Le dev ne doit pas spawner un second serveur qui entrerait en conflit.
        reuseExistingServer: true,
        timeout: 120_000,
        env: { VITEST: '0' },
      },
})
