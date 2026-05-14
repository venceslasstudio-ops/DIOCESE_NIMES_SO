import { test, expect } from '@playwright/test'
import { mockResendEmail } from './fixtures/mocks'

test.describe('newsletter double opt-in @rgpd', () => {
  test.beforeEach(async ({ page }) => {
    await mockResendEmail(page)
  })

  test('inscription newsletter envoie email confirmation', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel(/email|newsletter/i).fill('newsletter@test.local')
    await page.getByRole('button', { name: /s.inscrire/i }).click()
    await expect(page.getByText(/confirmation|email envoyé/i)).toBeVisible()
  })

  test('double opt-in verifie le token', async ({ page }) => {
    await page.goto('/newsletter/verify?token=fake-token')
    await expect(page.getByText(/confirmé|merci|inscription validée/i)).toBeVisible()
  })
})
