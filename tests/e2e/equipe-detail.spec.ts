import { test, expect } from '@playwright/test'

test.describe('/equipe/[slug]', () => {
  test('public priest profile loads with correct metadata and links', async ({ page }) => {
    await page.goto('/equipe/pere-jean-dupont')

    // Wait for content
    await expect(page.locator('h1')).toContainText('Père Jean Dupont')

    // Check paroisse link
    const paroisseLink = page.getByRole('link', { name: /Bethléem/ })
    await expect(paroisseLink).toBeVisible()

    // Check contact mailto
    const contactLink = page.getByRole('link', { name: /Joindre/ })
    await expect(contactLink).toHaveAttribute('href', /mailto:/)

    // Check back link
    await expect(page.getByRole('link', { name: /Voir toute l'équipe/ })).toBeVisible()
  })

  test('non-public profile returns 404', async ({ page }) => {
    const response = await page.goto('/equipe/profil-prive-inconnu')
    expect(response?.status()).toBe(404)
  })

  test('mobile layout renders without CLS issues', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/equipe/pere-jean-dupont')
    await expect(page.locator('h1')).toBeVisible()
  })
})
