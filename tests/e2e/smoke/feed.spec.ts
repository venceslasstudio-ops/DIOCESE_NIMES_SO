import { expect, test } from '@playwright/test'

/**
 * Smoke — Feed annonces NDE repond 200.
 * Tag @smoke pour filtrage en CI post-deploy prod.
 */
test.describe('Smoke — Feed Annonces @smoke', () => {
  test('feed annonces NDE repond 200', async ({ page }) => {
    const response = await page.goto('/notre-dame-des-enfants/annonces')
    expect(response?.status()).toBe(200)

    // Le contenu principal est present (pas de page d'erreur)
    const body = page.locator('body')
    await expect(body).toBeVisible()

    // Pas de texte d'erreur 500 visible
    const bodyText = await body.textContent()
    expect(bodyText).not.toMatch(/500|erreur serveur/i)
  })
})
