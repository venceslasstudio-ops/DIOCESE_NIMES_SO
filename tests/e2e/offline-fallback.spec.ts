import { test, expect } from '@playwright/test'

test.describe('offline fallback @critical', () => {
  test('service worker enregistre', async ({ page }) => {
    await page.goto('/')
    const sw = await page.evaluate(() =>
      navigator.serviceWorker?.ready.then(() => true).catch(() => false),
    )
    expect(sw).toBe(true)
  })

  test('page offline affiche fallback', async ({ page, context }) => {
    await page.goto('/')
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByText(/hors ligne|offline|pas de connexion/i)).toBeVisible()
    await context.setOffline(false)
  })
})
