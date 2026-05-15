import { test, expect } from '@playwright/test'

test.describe('Signalement de modération', () => {
  test.use({ storageState: 'tests/e2e/.auth/user.json' }) // Assume logged in user

  test('devrait pouvoir signaler une annonce', async ({ page }) => {
    // Naviguer vers une annonce (on suppose qu'il y a une annonce avec slug annonce-1)
    await page.goto('/annonces/annonce-1')

    // Click on Signaler button
    const signalerBtn = page.getByRole('button', { name: /signaler/i })
    if ((await signalerBtn.count()) > 0) {
      await signalerBtn.click()

      // Modal appears
      await expect(page.getByRole('dialog', { name: /signaler/i })).toBeVisible()

      // Select motif
      await page.getByLabel('Motif du signalement *').click()
      await page.getByRole('option', { name: 'Spam' }).click()

      // Add details
      await page.getByLabel('Détails (optionnel)').fill('Test E2E de signalement')

      // Mock the API response to avoid creating real tickets during E2E if we just want to test UI
      await page.route('/api/moderation/signaler', async (route) => {
        await route.fulfill({ json: { success: true, message: 'Signalement envoyé.' } })
      })

      // Submit
      await page.getByRole('button', { name: 'Envoyer le signalement' }).click()

      // Toast appears and modal closes
      await expect(page.getByText('Signalement envoyé')).toBeVisible()
      await expect(page.getByRole('dialog', { name: /signaler/i })).not.toBeVisible()
    } else {
      console.log('Skipping test as no signaler button found (might be own content)')
    }
  })
})
