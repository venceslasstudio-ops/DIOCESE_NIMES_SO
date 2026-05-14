import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — veille-obseques', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/veille-obseques')
    await checkA11y(page, { reportName: 'veille-obseques' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/veille-obseques')
    await expect(page.locator('h1')).toHaveCount(1)
  })

  test('tel link has accessible name', async ({ page }) => {
    await page.goto('/veille-obseques')
    const telLinks = page.locator('a[href^="tel:"]')
    const count = await telLinks.count()
    for (let i = 0; i < count; i++) {
      const link = telLinks.nth(i)
      const name = await link.getAttribute('aria-label')
      const text = await link.textContent()
      expect(name ?? text).toBeTruthy()
    }
  })
})
