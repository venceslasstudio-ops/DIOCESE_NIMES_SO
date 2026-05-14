import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — obseques', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/demarches/obseques')
    await checkA11y(page, { reportName: 'obseques' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/demarches/obseques')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
