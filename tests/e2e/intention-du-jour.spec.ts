import { test, expect } from '@playwright/test'

test.describe('Intention du jour (Homepage)', () => {
  test("Affiche l'intention du jour sur la page d'accueil", async ({ page }) => {
    await page.goto('/')

    // Le titre "Intention du Jour" doit être visible
    await expect(page.getByRole('heading', { name: /Intention du Jour/i })).toBeVisible()

    // Le bouton "Déposer une intention" doit être présent et pointer vers /prier/intentions
    const link = page.getByRole('link', { name: /Déposer une intention/i })
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', '/prier/intentions')
  })
})
