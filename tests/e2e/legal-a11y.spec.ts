import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('Legal pages a11y', () => {
  test('mentions-legales has no accessibility violations', async ({ page }) => {
    await page.goto('/mentions-legales')
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('cgu has no accessibility violations', async ({ page }) => {
    await page.goto('/cgu')
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('politique-de-confidentialite has no accessibility violations', async ({ page }) => {
    await page.goto('/politique-de-confidentialite')
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })
})
