import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — notifications', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/notifications')
    await checkA11y(page, { reportName: 'notifications' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/notifications')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
