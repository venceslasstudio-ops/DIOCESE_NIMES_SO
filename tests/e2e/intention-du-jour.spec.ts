import { test, expect } from '@playwright/test'
import { freezeAt } from './fixtures/clock'

test.describe('Intention du jour (Homepage)', () => {
  test.beforeEach(async ({ page }) => {
    await freezeAt(page, '2026-05-13T08:00:00Z')
  })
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
