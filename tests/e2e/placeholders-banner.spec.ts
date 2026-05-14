import { test, expect } from '@playwright/test'

const PLACEHOLDERS = ['bethleem', 'caissargues', 'saint-pierre', 'saint-cesaire']

test.describe('Placeholder parishes enrichment banner', () => {
  for (const slug of PLACEHOLDERS) {
    test(`shows banner on ${slug}`, async ({ page }) => {
      await page.goto(`/paroisses/${slug}`)
      await expect(page.locator('[data-testid="enrichment-banner"]')).toBeVisible()
    })
  }
})
