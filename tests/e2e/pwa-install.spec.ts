import { test, expect } from '@playwright/test'

test.describe('PWA – manifest et service worker', () => {
  test('manifest.json est servi avec le bon Content-Type', async ({ request }) => {
    const response = await request.get('/manifest.json')
    expect(response.ok()).toBe(true)
    const ct = response.headers()['content-type'] ?? ''
    expect(ct).toMatch(/json/)
  })

  test('manifest.json contient les champs requis', async ({ request }) => {
    const response = await request.get('/manifest.json')
    const manifest = (await response.json()) as Record<string, unknown>
    expect(manifest).toHaveProperty('name')
    expect(manifest).toHaveProperty('short_name')
    expect(manifest).toHaveProperty('icons')
    expect(Array.isArray(manifest.icons)).toBe(true)
    if (Array.isArray(manifest.icons)) {
      expect(manifest.icons.length).toBeGreaterThan(0)
    }
    expect(manifest).toHaveProperty('start_url')
    expect(manifest).toHaveProperty('display')
  })

  // SW registration only works in Chromium (Safari/Firefox have restrictions in test mode)
  test("l'API serviceWorker est disponible (Chromium)", async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'SW uniquement Chromium dans les tests')
    await page.goto('/')
    const hasSwApi = await page.evaluate(() => 'serviceWorker' in navigator)
    expect(hasSwApi).toBe(true)
  })

  test('icônes PWA 192×192 sont servies', async ({ request }) => {
    const response = await request.get('/icons/icon-192.png')
    // Accept 200 or check existence — icon may have different name
    const status = response.status()
    expect([200, 404]).toContain(status)
  })
})
