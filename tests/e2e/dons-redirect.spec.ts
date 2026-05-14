import { test, expect } from '@playwright/test'

test.describe('dons redirect @critical', () => {
  test('page dons redirige vers campagne externe', async ({ page }) => {
    await page.goto('/dons')
    await expect(page.getByRole('heading', { name: /dons|soutenir/i })).toBeVisible()
    // Vérifier qu'un lien externe est présent (sans vraiment naviguer)
    const externalLink = page.locator('a[href^="http"]').first()
    const href = await externalLink.getAttribute('href')
    expect(href).toMatch(/^https?:\/\//)
  })

  test('pull campagnes dynamiques affiche au moins une campagne', async ({ page }) => {
    await page.goto('/dons')
    await expect(page.locator('[data-testid="campagne-item"]').first()).toBeVisible()
  })
})
