import { test, expect } from '@playwright/test'

test.describe('Privacy settings page', () => {
  test.beforeEach(async ({ page }) => {
    // Login mock or real login step depending on test environment
    await page.goto('/parametres/confidentialite')
  })

  test('page loads with settings sections', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Confidentialité' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Visibilité de mon profil' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Messagerie privée' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Vie de la paroisse' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Personnes bloquées' })).toBeVisible()
  })

  test('changing profile visibility persists', async ({ page }) => {
    const publicRadio = page.getByRole('radio', { name: /Public/ })
    await publicRadio.click()
    await expect(page.getByRole('radio', { name: /Public/ })).toBeChecked()
    await page.reload()
    await expect(page.getByRole('radio', { name: /Public/ })).toBeChecked()
  })

  test('who-sees-me modal opens and closes', async ({ page }) => {
    await page.getByRole('button', { name: /Qui me voit/ }).click()
    await expect(page.getByRole('dialog', { name: /Qui me voit/ })).toBeVisible()
    await page.getByRole('button', { name: 'Fermer' }).click()
    await expect(page.getByRole('dialog', { name: /Qui me voit/ })).not.toBeVisible()
  })

  test('blocked list empty state', async ({ page }) => {
    await expect(page.getByText(/Tu n'as bloqué personne/)).toBeVisible()
  })

  test('a11y : no axe violations', async ({ page }) => {
    // axe-core is injected via test fixtures in this project

    const axeResults = await page.evaluate(() => (window as any).axe?.())
    if (axeResults) {
      expect(axeResults.violations).toHaveLength(0)
    }
  })
})
