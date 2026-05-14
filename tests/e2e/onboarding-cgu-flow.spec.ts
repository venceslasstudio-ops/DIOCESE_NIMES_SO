import { test, expect } from '@playwright/test'

test.describe('Onboarding CGU flow', () => {
  test('cannot finish onboarding without checking both legal boxes', async ({ page }) => {
    // This requires a fresh un-onboarded user — stub test documenting expected behavior.
    // In CI this should run with a seeded test user that has not accepted CGU.
    await page.goto('/onboarding')

    // Try to proceed without checking boxes
    const finishButton = page.locator('button:has-text("Terminer")')
    await expect(finishButton).toBeDisabled()
  })

  test('legal update page renders for re-acceptance', async ({ page }) => {
    await page.goto('/onboarding/legal-update?docs=cgu,conf')
    await expect(page.locator('h1')).toContainText('Mise à jour des conditions')
    await expect(page.locator('button:has-text("Accepter et continuer")')).toBeVisible()
  })
})
