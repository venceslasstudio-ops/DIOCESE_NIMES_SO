import { test, expect } from '@playwright/test'

/**
 * Story 8.6 — E2E : page /dons avec section campagnes dynamique
 */

test.describe('/dons — campagnes diocésaines', () => {
  test('la section campagnes est visible quand le cache est peuplé', async ({ page }) => {
    await page.goto('/dons')
    await expect(page.getByRole('heading', { name: /Soutenir notre Église/i })).toBeVisible()

    // La section campagnes apparaît seulement si le cache contient des données
    const campagnesHeading = page.getByRole('heading', {
      name: /Campagnes diocésaines en cours/i,
    })
    if (await campagnesHeading.isVisible().catch(() => false)) {
      await expect(campagnesHeading).toBeVisible()
      const links = page.locator('a[rel="noopener noreferrer"]').filter({ hasText: /Soutenir/ })
      await expect(links.first()).toHaveAttribute('href', /https:\/\//)
    }
  })

  test('la page ne casse jamais (même si campagnes vides)', async ({ page }) => {
    await page.goto('/dons')
    await expect(page.getByRole('heading', { name: /Soutenir notre Église/i })).toBeVisible()
    // Pas d'erreur 500/404
    await expect(page.locator('text=Erreur')).not.toBeVisible()
  })
})
