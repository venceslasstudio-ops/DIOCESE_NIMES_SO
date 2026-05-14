import { test, expect } from '@playwright/test'
import { loginAsRole } from './fixtures/auth'

test.describe('export donnees RGPD @rgpd @critical', () => {
  test('utilisateur peut demander export ZIP', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres/confidentialite')
    await page.getByRole('button', { name: /exporter mes données/i }).click()
    await expect(page.getByText(/préparation|email|lien/i)).toBeVisible()
  })

  test('email de téléchargement reçu (mock)', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres/confidentialite')
    await page.getByRole('button', { name: /exporter mes données/i }).click()
    await expect(page.getByText(/email envoyé|lien envoyé/i)).toBeVisible()
  })
})
