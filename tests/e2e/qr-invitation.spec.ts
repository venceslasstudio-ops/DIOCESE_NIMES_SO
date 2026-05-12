import { test, expect } from '@playwright/test'

/**
 * E2E QR invitation (story 6.10).
 *
 * Scaffolds — full tests require seeded admin + regular user accounts.
 */

test.describe('QR invitation flow', () => {
  test('scan page shows welcome and activation button', async ({ page }) => {
    // Placeholder — requires a valid QR code seeded in test DB
    test.skip(true, 'Requires seeded QR code')
  })

  test('activation page succeeds with recent scan cookie', async ({ page }) => {
    test.skip(true, 'Requires seeded QR + auth session')
  })

  test('activation page fails without recent scan cookie', async ({ page }) => {
    test.skip(true, 'Requires seeded QR + auth session')
  })

  test('poster endpoint returns HTML print page', async ({ request }) => {
    test.skip(true, 'Requires seeded QR code')
  })
})
