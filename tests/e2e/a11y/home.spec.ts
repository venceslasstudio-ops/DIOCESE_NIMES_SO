import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — home', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/')
    await checkA11y(page, { reportName: 'home' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('h1')).toHaveCount(1)
  })

  test('skip links visible on first Tab', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('Tab')
    const skipLink = page.locator('a[href="#main-content"]')
    await expect(skipLink).toBeVisible()
  })

  test('main landmark exists', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('main#main-content')).toHaveCount(1)
  })
})
