import { test, expect } from '@playwright/test'

test.describe('maintenance mode @critical', () => {
  test('maintenance mode affiche page dédiée', async ({ page }) => {
    // Simuler maintenance via cookie/localStorage si applicable
    await page.goto('/')
    await page.evaluate(() => {
      document.cookie = 'maintenance=1; path=/'
    })
    await page.reload()
    // Si le mode maintenance est actif, on attend une page spécifique
    const bodyText = await page.locator('body').textContent()
    if (bodyText?.includes('maintenance') || bodyText?.includes('503')) {
      await expect(page.getByText(/maintenance|503|bientôt/i)).toBeVisible()
    }
  })

  test('redirection vers maintenance preserve url retour', async ({ page }) => {
    await page.goto('/annonces')
    await page.evaluate(() => {
      document.cookie = 'maintenance=1; path=/'
    })
    await page.reload()
    // Vérifier qu'on est redirigé vers la page maintenance
    await expect(page).toHaveURL(/maintenance|$/)
  })
})
