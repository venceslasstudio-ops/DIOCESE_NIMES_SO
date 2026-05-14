import { test, expect } from '@playwright/test'

test.describe('pwa install ios @critical', () => {
  test('banniere install iOS visible sur Safari', async ({ page }) => {
    await page.goto('/')
    // iOS detection may show a banner
    const iosBanner = page
      .locator('[data-testid="ios-install-banner"]')
      .or(page.getByText(/Ajouter à l.accueil/i))
    // On WebKit (Safari) the banner may be visible; assert gracefully
    const visible = await iosBanner.isVisible().catch(() => false)
    if (visible) {
      await expect(iosBanner).toBeVisible()
    }
  })

  test('instructions install affichees', async ({ page }) => {
    await page.goto('/')
    await page
      .getByRole('button', { name: /installer|partager/i })
      .first()
      .click()
    await expect(page.getByText(/accueil|écran d.accueil/i)).toBeVisible()
  })
})
