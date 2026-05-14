import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — onboarding', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/onboarding')
    await checkA11y(page, { reportName: 'onboarding' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/onboarding')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
