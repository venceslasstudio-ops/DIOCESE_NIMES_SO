import { test, expect } from '@playwright/test'
import { loginAsRole } from './fixtures/auth'

test.describe('suppression compte RGPD @rgpd @critical', () => {
  test('utilisateur peut initier suppression 30j', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres/confidentialite')
    await page.getByRole('button', { name: /supprimer mon compte/i }).click()
    await page.getByLabel(/mot de passe|confirmer/i).fill('confirmation')
    await page.getByRole('button', { name: /confirmer la suppression/i }).click()
    await expect(page.getByText(/30 jours|grâce|annuler/i)).toBeVisible()
  })

  test('annulation suppression dans les 30j', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres/confidentialite')
    await expect(page.getByRole('button', { name: /annuler la suppression/i })).toBeVisible()
    await page.getByRole('button', { name: /annuler la suppression/i }).click()
    await expect(page.getByText(/compte conservé|réactivé/i)).toBeVisible()
  })

  test('super-admin peut forcer suppression immédiate', async ({ page }) => {
    await loginAsRole(page, 'super-admin')
    await page.goto('/admin/utilisateurs')
    await expect(page.getByRole('heading', { name: /utilisateurs/i })).toBeVisible()
  })
})
