import { test, expect } from '@playwright/test'

test.describe('Legal pages', () => {
  test('Mentions légales page renders', async ({ page }) => {
    await page.goto('/mentions-legales')
    await expect(page.locator('h1')).toContainText('Mentions légales')
    await expect(page.locator('footer')).toContainText('Version')
    await expect(page.locator('a[href="/mentions-legales/historique"]')).toBeVisible()
  })

  test('CGU page renders', async ({ page }) => {
    await page.goto('/cgu')
    await expect(page.locator('h1')).toContainText("Conditions générales d'utilisation")
    await expect(page.locator('footer')).toContainText('Version')
    await expect(page.locator('a[href="/cgu/historique"]')).toBeVisible()
  })

  test('Politique de confidentialité page renders', async ({ page }) => {
    await page.goto('/politique-de-confidentialite')
    await expect(page.locator('h1')).toContainText('Politique de confidentialité')
    await expect(page.locator('footer')).toContainText('Version')
    await expect(page.locator('a[href="/politique-de-confidentialite/historique"]')).toBeVisible()
  })

  test('Footer links are present on homepage', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('footer a[href="/mentions-legales"]')).toBeVisible()
    await expect(page.locator('footer a[href="/cgu"]')).toBeVisible()
    await expect(page.locator('footer a[href="/politique-de-confidentialite"]')).toBeVisible()
  })
})
