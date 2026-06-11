import { test, expect } from '@playwright/test'
import { freezeAt } from './fixtures/clock'

// Ollio v3 : /veille-obseques est « phone-first » — hero rouge avec CTA tel:,
// démarches immédiates, lien vers la démarche complète. Le formulaire urgent
// (nom/téléphone/message) a été retiré de la page lors de la refonte design
// (commit ed8a368) au profit de l'appel direct à la permanence diocésaine.

test.describe('veille obseques @critical', () => {
  test.beforeEach(async ({ page }) => {
    await freezeAt(page, '2026-05-13T08:00:00Z')
  })

  test('page veille obsèques charge et affiche le numéro d urgence', async ({ page }) => {
    await page.goto('/veille-obseques')
    await expect(page.getByRole('heading', { name: /Veille obsèques/i })).toBeVisible()
    await expect(page.getByText(/06 08 93 81 07/)).toBeVisible()
  })

  test('lien tel: pointe vers la permanence diocésaine', async ({ page }) => {
    await page.goto('/veille-obseques')
    const telLink = page.locator('a[href^="tel:"]').first()
    await expect(telLink).toBeVisible()
    const href = await telLink.getAttribute('href')
    expect(href).toMatch(/0608938107|33608938107/)
  })

  test('CTA vers la démarche obsèques complète', async ({ page }) => {
    await page.goto('/veille-obseques')
    const cta = page.getByRole('link', { name: /démarche complète/i })
    await expect(cta).toBeVisible()
    await expect(cta).toHaveAttribute('href', '/demarches/obseques')
  })
})
