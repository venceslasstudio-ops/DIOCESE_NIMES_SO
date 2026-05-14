import { test, expect } from '@playwright/test'

test.describe('404 page @smoke', () => {
  test('page inconnue affiche 404 custom', async ({ page }) => {
    await page.goto('/page-qui-n-existe-pas-12345')
    await expect(page.getByRole('heading', { name: /404|introuvable/i })).toBeVisible()
  })

  test('bouton retour home fonctionne', async ({ page }) => {
    await page.goto('/page-qui-n-existe-pas')
    await page.getByRole('link', { name: /accueil|retour/i }).click()
    await expect(page).toHaveURL(/\/accueil|\/$/)
  })
})
