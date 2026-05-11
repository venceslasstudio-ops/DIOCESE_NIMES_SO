/**
 * Story 5.1 — E2E : Push Opt-In Button
 *
 * Chromium uniquement : WebKit ne supporte pas les permissions de test pure.
 * Skip explicite pour WebKit avec note dans le test.
 */

import { test, expect } from '@playwright/test'

test.describe('Push Opt-In @chromium', () => {
  test.beforeEach(async ({ browserName, context }) => {
    if (browserName === 'webkit') {
      test.skip(true, 'Safari ne supporte pas les permissions de test pure en WebKit — skip')
    }
    // Grant notification permission
    await context.grantPermissions(['notifications'])
  })

  test('le bouton passe de Activer à Désactiver après click', async ({ page }) => {
    // Mock la page paramètres (ou une page de test) avec le bouton
    await page.goto('/parametres')

    // Mock le pushManager côté client pour éviter la dépendance à VAPID réel
    await page.evaluate(() => {
      // @ts-expect-error — mocking pushManager
      navigator.serviceWorker = {
        ready: Promise.resolve({
          pushManager: {
            subscribe: () =>
              Promise.resolve({
                toJSON: () => ({
                  endpoint: 'https://fcm.googleapis.com/fcm/send/playwright-test',
                  keys: {
                    p256dh:
                      'BMTJ6yxxN7UeSMSwDMmNhLW3zLQ6u9A3d_c7z2x8X1X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X5X',
                    auth: 'dGHY8k7X2Q5X5X5X5X5X5X',
                  },
                  expirationTime: null,
                }),
                unsubscribe: () => Promise.resolve(true),
              }),
            getSubscription: () => Promise.resolve(null),
          },
        }),
      }
    })

    // Mock l'API vapid-public-key
    await page.route('/api/push/vapid-public-key', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ publicKey: 'BCN4Wz1Jp...fake-key' }),
      }),
    )

    // Mock l'API subscribe
    await page.route('/api/push/subscribe', (route) =>
      route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, action: 'created' }),
      }),
    )

    // Mock l'API unsubscribe
    await page.route('/api/push/unsubscribe', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      }),
    )

    // Le bouton devrait être visible
    const btn = page.locator('button', { hasText: /Activer les notifications/i })
    await expect(btn).toBeVisible()

    // Click → passe à Désactiver
    await btn.click()
    await expect(page.locator('button', { hasText: /Désactiver les notifications/i })).toBeVisible()
  })
})
