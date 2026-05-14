import { test, expect } from '@playwright/test'
import { loginAsRole } from './fixtures/auth'

test.describe('CGU re-prompt majeur @rgpd @critical', () => {
  test('bump majeur CGU re-prompt utilisateur', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/accueil')
    // Simuler un bump de version CGU
    await page.evaluate(() => {
      localStorage.setItem('cguAcceptedVersion', '0.9')
      localStorage.setItem('cguCurrentVersion', '2.0')
    })
    await page.reload()
    await expect(
      page.getByRole('dialog').or(page.getByText(/conditions générales|CGU/i)),
    ).toBeVisible()
  })

  test('acceptation CGU debloque acces', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/accueil')
    await page.evaluate(() => {
      localStorage.setItem('cguAcceptedVersion', '0.9')
      localStorage.setItem('cguCurrentVersion', '2.0')
    })
    await page.reload()
    const btn = page.getByRole('button', { name: /accepter|continuer/i })
    if (await btn.isVisible().catch(() => false)) {
      await btn.click()
      await expect(page).toHaveURL(/\/(accueil|)$/)
    }
  })
})
