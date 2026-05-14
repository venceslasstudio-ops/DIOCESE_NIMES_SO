import { expect, test } from '@playwright/test'

/**
 * Smoke — /communaute/calendrier charge.
 * Tag @smoke pour filtrage en CI post-deploy prod.
 */
test.describe('Smoke — Calendrier @smoke', () => {
  test('page calendrier charge sans erreur 5xx', async ({ page }) => {
    const response = await page.goto('/communaute/calendrier')
    expect(response?.status()).toBeLessThan(500)

    // Corps de page visible
    await expect(page.locator('body')).toBeVisible()

    // Pas de message d'erreur serveur
    const bodyText = await page.locator('body').textContent()
    expect(bodyText).not.toMatch(/500|erreur serveur/i)
  })
})
