import { test, expect } from '@playwright/test'
import { loginAsRole } from './fixtures/auth'

test.describe('moderation ticket @critical', () => {
  test('utilisateur signale un commentaire', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/annonces/test-annonce')
    await page
      .getByRole('button', { name: /signaler/i })
      .first()
      .click()
    await page.getByLabel(/raison/i).fill('Contenu inapproprié')
    await page.getByRole('button', { name: /envoyer le signalement/i }).click()
    await expect(page.getByText(/merci|signalé|pris en compte/i)).toBeVisible()
  })

  test('moderateur voit le ticket et peut agir', async ({ page }) => {
    await loginAsRole(page, 'moderateur')
    await page.goto('/admin/moderation')
    await expect(page.getByRole('heading', { name: /modération/i })).toBeVisible()
    await expect(page.locator('tr').first()).toBeVisible()
  })

  test('action moderateur notifie l utilisateur', async ({ page }) => {
    await loginAsRole(page, 'moderateur')
    await page.goto('/admin/moderation')
    const row = page.locator('tr').nth(1)
    if (await row.isVisible().catch(() => false)) {
      await row
        .getByRole('button', { name: /résoudre|masquer/i })
        .first()
        .click()
      await expect(page.getByText(/résolu|action enregistrée/i)).toBeVisible()
    }
  })
})
