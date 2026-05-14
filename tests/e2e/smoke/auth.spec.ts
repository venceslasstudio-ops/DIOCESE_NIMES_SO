import { expect, test } from '@playwright/test'

/**
 * Smoke — Page login affiche formulaire magic link.
 * Tag @smoke pour filtrage en CI post-deploy prod.
 */
test.describe('Smoke — Auth @smoke', () => {
  test('page /connexion affiche le formulaire magic link', async ({ page }) => {
    const response = await page.goto('/connexion')
    expect(response?.status()).toBeLessThan(500)

    // Champ email visible
    await expect(page.getByLabel(/adresse email/i)).toBeVisible()

    // Bouton envoi lien visible
    await expect(page.getByRole('button', { name: /recevoir un lien/i })).toBeVisible()

    // Titre de page mentionne connexion
    const title = await page.title()
    expect(title.toLowerCase()).toContain('connexion')
  })
})
