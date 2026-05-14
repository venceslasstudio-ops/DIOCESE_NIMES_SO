import { test, expect } from '@playwright/test'
import { loginAsRole } from './fixtures/auth'

test.describe('verification badge @critical', () => {
  test('utilisateur non verifie voit invitation verification', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/profil')
    await expect(page.getByText(/vérifier|badge|vérification/i)).toBeVisible()
  })

  test('utilisateur verifie voit badge', async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie')
    await page.goto('/profil')
    await expect(
      page.locator('[data-testid="verified-badge"]').or(page.getByText(/vérifié/i)),
    ).toBeVisible()
  })

  test('pretre a badge automatique', async ({ page }) => {
    await loginAsRole(page, 'pretre')
    await page.goto('/profil')
    await expect(
      page.locator('[data-testid="verified-badge"]').or(page.getByText(/vérifié|prêtre/i)),
    ).toBeVisible()
  })
})
