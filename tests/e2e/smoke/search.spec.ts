import { expect, test } from '@playwright/test'

/**
 * Smoke — /recherche?q=test repond < 500 ms.
 * Tag @smoke pour filtrage en CI post-deploy prod.
 */
test.describe('Smoke — Recherche @smoke', () => {
  test('recherche avec query repond en < 500 ms', async ({ page }) => {
    const start = Date.now()
    const response = await page.goto('/recherche?q=test')
    const duration = Date.now() - start

    expect(response?.status()).toBe(200)
    expect(duration, `Search response ${duration}ms > 500ms`).toBeLessThan(500)

    // Corps de page visible
    await expect(page.locator('body')).toBeVisible()
  })
})
