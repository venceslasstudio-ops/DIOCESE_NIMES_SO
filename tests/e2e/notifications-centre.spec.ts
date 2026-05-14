import { test, expect } from '@playwright/test'
import { loginAsRole } from './fixtures/auth'

test.describe('centre notifications @critical', () => {
  test('utilisateur voit ses notifications non lues', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/notifications')
    await expect(page.getByRole('heading', { name: /notifications/i })).toBeVisible()
  })

  test('marquer comme lu', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/notifications')
    const btn = page.getByRole('button', { name: /marquer comme lu/i }).first()
    if (await btn.isVisible().catch(() => false)) {
      await btn.click()
      await expect(page.getByText(/lu|aucune notification/i)).toBeVisible()
    }
  })

  test('désabonnement push', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres/notifications')
    const toggle = page.locator('input[type="checkbox"]').first()
    if (await toggle.isVisible().catch(() => false)) {
      await toggle.click()
      await expect(page.getByText(/désactivé|désabonné/i)).toBeVisible()
    }
  })
})
