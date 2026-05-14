import { test, expect } from '@playwright/test'
import { freezeAt } from './fixtures/clock'

test.describe('Intentions de prière', () => {
  test.beforeEach(async ({ page }) => {
    await freezeAt(page, '2026-05-13T08:00:00Z')
  })
  test('Parcours critique: soumission et affichage', async ({ page }) => {
    // Navigate to the intentions page
    await page.goto('/prier/intentions')

    // Wait for the page to load
    await expect(page.getByRole('heading', { name: 'Intentions de prière' })).toBeVisible()

    // Fill the form
    await page.getByLabel('Texte de votre intention').fill('Seigneur, je te confie ma famille.')

    // Uncheck "Rester anonyme"
    await page.getByLabel('Rester anonyme').uncheck()

    // Fill the name
    await page.getByLabel('Prénom').fill('Jean')

    // Submit the form
    await page.getByRole('button', { name: 'Confier cette intention' }).click()

    // Wait for the success toast
    await expect(page.getByText('Votre intention a été confiée')).toBeVisible()

    // The form should be reset
    await expect(page.getByLabel('Texte de votre intention')).toHaveValue('')
    await expect(page.getByLabel('Rester anonyme')).toBeChecked()
  })

  test('Affiche les intentions validées', async ({ page }) => {
    // Navigate to the intentions page
    await page.goto('/prier/intentions')

    // Wait for the community intentions section
    await expect(page.getByRole('heading', { name: 'Intentions de la communauté' })).toBeVisible()

    // Ensure that some intentions or the empty state is displayed
    // Either there are cards, or the "Aucune intention" text
    const cards = page.locator('.lucide-flame')
    const emptyText = page.getByText('Aucune intention pour le moment')

    await expect(cards.first().or(emptyText)).toBeVisible()
  })
})
