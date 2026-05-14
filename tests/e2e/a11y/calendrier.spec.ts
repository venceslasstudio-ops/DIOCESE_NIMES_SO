import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — calendrier', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/communaute/calendrier')
    await checkA11y(page, { reportName: 'calendrier' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/communaute/calendrier')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
