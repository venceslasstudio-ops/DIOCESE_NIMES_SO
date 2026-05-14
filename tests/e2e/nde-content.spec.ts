import { test, expect } from '@playwright/test'

test.describe('NDE seed content', () => {
  test('paroisse page loads with content', async ({ page }) => {
    await page.goto('/paroisses/notre-dame-des-enfants')
    await expect(page.locator('h1')).toContainText('Notre-Dame des Enfants')
  })

  test('no enrichment banner on complet parish', async ({ page }) => {
    await page.goto('/paroisses/notre-dame-des-enfants')
    await expect(page.locator('[data-testid="enrichment-banner"]')).toBeHidden()
  })
})
