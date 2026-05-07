import { test, expect } from '@playwright/test'

test.describe('Health endpoint', () => {
  test('GET /api/health responds with JSON', async ({ request }) => {
    const response = await request.get('/api/health')
    // Accept both 200 (DB up) and 503 (DB down / offline in CI)
    expect([200, 503]).toContain(response.status())
    const body = (await response.json()) as Record<string, unknown>
    expect(body).toHaveProperty('ok')
    expect(body).toHaveProperty('timestamp')
    expect(typeof body.ok).toBe('boolean')
  })

  test('GET /api/health timestamp is valid ISO 8601', async ({ request }) => {
    const response = await request.get('/api/health')
    const body = (await response.json()) as Record<string, unknown>
    const timestamp = body.timestamp
    if (typeof timestamp !== 'string') throw new Error('timestamp is not a string')
    const ts = new Date(timestamp)
    expect(ts.getTime()).not.toBeNaN()
  })
})
