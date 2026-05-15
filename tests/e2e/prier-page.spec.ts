import { test, expect } from '@playwright/test'

test.describe('Prier Page', () => {
  test('should display the daily readings and liturgical information', async ({ page }) => {
    await page.goto('/prier')

    // Title should be visible
    await expect(
      page
        .locator('h1:has-text("Lectures du jour")')
        .or(page.locator('h1:has-text("Prier aujourd\'hui")')),
    ).toBeVisible()

    // Check for SEO metadata
    await expect(page).toHaveTitle(/Prier aujourd'hui — Nîmes Sud-Ouest/)

    // Depending on AELF API (or cache), we either see fallback iframe or actual content.
    // We check for either the fallback iframe or the actual lecture content.
    const hasIframe = (await page.locator('iframe[title="Lectures du jour AELF"]').count()) > 0

    if (hasIframe) {
      await expect(page.locator('iframe[title="Lectures du jour AELF"]')).toBeVisible()
    } else {
      // Expecting real content
      // E.g. Liturgical day name or fete
      await expect(page.locator('header').getByText(/Saint|fête|dimanche|jour/i)).toBeVisible()

      // Lectures wrapper should exist
      await expect(page.locator('article').first()).toBeVisible()
    }
  })
})
