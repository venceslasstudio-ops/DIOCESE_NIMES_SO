/**
 * playwright.cross-browser.config.ts
 *
 * Configuration dédiée aux smoke cross-browser (chromium / firefox / webkit).
 * Cible les routes publiques uniquement — pas de setup auth.
 *
 * Usage : pnpm test:cross-browser
 */
import { defineConfig, devices } from '@playwright/test'

const CI = !!process.env.CI

const externalBase = process.env.PLAYWRIGHT_BASE_URL ?? process.env.BASE_URL
const isRemoteTarget =
  !!externalBase && !externalBase.includes('localhost') && !externalBase.includes('127.0.0.1')

export default defineConfig({
  testDir: './tests/cross-browser',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 2 : undefined,
  reporter: CI
    ? [['github'], ['html', { open: 'never', outputFolder: 'playwright-report-cross-browser' }]]
    : [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-cross-browser' }]],
  timeout: 60_000,
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    actionTimeout: CI ? 15_000 : 10_000,
    trace: 'retain-on-failure',
    video: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['iPhone 14'] },
    },
  ],
  webServer: isRemoteTarget
    ? undefined
    : {
        command: 'pnpm dev',
        url: 'http://localhost:3000',
        // Réutilise systématiquement un serveur déjà lancé (en local comme en CI)
        // afin d'éviter de re-spawner et bloquer le port 3000.
        reuseExistingServer: true,
        timeout: 120_000,
        env: { VITEST: '0' },
      },
})
