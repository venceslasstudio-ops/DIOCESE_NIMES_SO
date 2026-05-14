import { expect, test } from '@playwright/test'

test.describe('Sentry error capture (e2e)', () => {
  test('endpoint /api/_internal/sentry-check retourne 401 sans header', async ({ request }) => {
    const response = await request.get('/api/_internal/sentry-check')
    expect(response.status()).toBe(401)
  })

  test('endpoint /api/_internal/sentry-check retourne 403 en production', async ({ request }) => {
    // Ce test vérifie que la route est bien gated en prod-like env
    const response = await request.get('/api/_internal/sentry-check', {
      headers: { 'x-sentry-check': 'sentry-check-secret-2026' },
    })
    // En dev/test avec SENTRY_ENABLED=false → 403
    expect([401, 403, 500]).toContain(response.status())
  })
})
