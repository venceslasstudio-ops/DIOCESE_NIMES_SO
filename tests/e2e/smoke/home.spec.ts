import { expect, test } from '@playwright/test'

/**
 * Smoke — Accueil charge < 3 s, navbar visible.
 * Tag @smoke pour filtrage en CI post-deploy prod.
 */
test.describe('Smoke — Accueil @smoke', () => {
  test('page accueil charge en < 3 s et navbar est visible', async ({ page }) => {
    const start = Date.now()
    const response = await page.goto('/')
    const duration = Date.now() - start

    expect(response?.status()).toBe(200)
    expect(duration, `Home TTFB ${duration}ms > 3000ms`).toBeLessThan(3000)

    // Navbar principale visible
    const nav = page.locator('nav[aria-label="Navigation principale"]')
    await expect(nav).toBeVisible({ timeout: 5_000 })

    // Titre non vide
    const title = await page.title()
    expect(title.length).toBeGreaterThan(0)
  })
})
