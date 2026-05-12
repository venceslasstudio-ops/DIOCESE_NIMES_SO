import { test, expect } from '@playwright/test'

import { loginAsRole, logout } from './fixtures/auth'

test.describe('account export e2e', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
    await loginAsRole(page, 'utilisateur-verifie')
  })

  test('request export from settings page', async ({ page }) => {
    await page.goto('/parametres/compte')
    await expect(page.getByRole('heading', { name: /compte & données/i })).toBeVisible()

    const exportBtn = page.getByRole('button', { name: /demander un export/i })
    await expect(exportBtn).toBeVisible()
    await exportBtn.click()

    // Le statut devrait passer à "en préparation"
    await expect(page.getByText(/en préparation/i)).toBeVisible()
  })
})
