import { expect, test } from '@playwright/test'

/**
 * Smoke — Sélecteur de paroisse présent et interactif sur la home.
 * Tag @smoke pour filtrage en CI post-deploy prod.
 */
test.describe('Smoke — Sélecteur Paroisse @smoke', () => {
  test('sélecteur de paroisse visible sur la home', async ({ page }) => {
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)

    const selector = page.locator('[data-testid="parish-selector"]')
    await expect(selector).toBeVisible({ timeout: 5_000 })
  })
})
