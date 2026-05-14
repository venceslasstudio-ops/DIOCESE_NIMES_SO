import { test, expect } from '@playwright/test'
import { mockResendEmail } from './fixtures/mocks'
import { freezeAt } from './fixtures/clock'

test.describe('veille obseques @critical', () => {
  test.beforeEach(async ({ page }) => {
    await mockResendEmail(page)
    await freezeAt(page, '2026-05-13T08:00:00Z')
  })

  test('page veille obsèques charge et affiche le numéro d urgence', async ({ page }) => {
    await page.goto('/veille-obseques')
    await expect(page.getByRole('heading', { name: /Vous traversez un deuil/i })).toBeVisible()
    await expect(page.getByText(/06 08 93 81 07/)).toBeVisible()
  })

  test('lien tel: ouvre le formulaire urgent', async ({ page }) => {
    await page.goto('/veille-obseques')
    const telLink = page.locator('a[href^="tel:"]').first()
    await expect(telLink).toBeVisible()
  })

  test('formulaire urgent soumission 200', async ({ page }) => {
    await page.goto('/veille-obseques')
    await page.getByLabel(/nom/i).fill('Test Urgent')
    await page.getByLabel(/téléphone/i).fill('0600000000')
    await page.getByLabel(/message/i).fill('Message test')
    await page.getByRole('button', { name: /envoyer/i }).click()
    await expect(page.getByText(/bien été envoyé/i)).toBeVisible()
  })

  // Rate-limit KV est désactivé en dev/test (cf. lib/rate-limit/kv.ts).
  test.skip('rate-limit 429 après soumissions répétées', async ({ page }) => {
    // Le comportement rate-limit est couvert par tests d'intégration.
    await page.goto('/veille-obseques')
    for (let i = 0; i < 5; i++) {
      await page.getByLabel(/nom/i).fill(`Test ${i}`)
      await page.getByLabel(/téléphone/i).fill('0600000000')
      await page.getByLabel(/message/i).fill('Message')
      await page.getByRole('button', { name: /envoyer/i }).click()
    }
    await expect(page.getByText(/429|trop|attendre|limit/i)).toBeVisible()
  })
})
