import { test, expect } from '@playwright/test'

test.describe('ICS Endpoints', () => {
  test('returns 200 and correct Content-Type for a valid parish slug', async ({ request }) => {
    const response = await request.get('/api/calendar/bethleem.ics')
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('text/calendar')
    expect(response.headers()['content-disposition']).toContain(
      'attachment; filename="paroisse-bethleem.ics"',
    )
    const body = await response.text()
    expect(body).toContain('BEGIN:VCALENDAR')
    expect(body).toContain('END:VCALENDAR')
  })

  test('returns 404 for an invalid slug', async ({ request }) => {
    const response = await request.get('/api/calendar/invalid-slug.ics')
    expect(response.status()).toBe(404)
    expect(response.headers()['content-type']).toContain('text/plain')
  })

  test('returns 200 for "toutes" slug', async ({ request }) => {
    const response = await request.get('/api/calendar/toutes.ics')
    expect(response.status()).toBe(200)
  })

  test('liturgique.ics endpoint returns 200 and has correct events', async ({ request }) => {
    const response = await request.get('/api/calendar/liturgique')
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('text/calendar')
    const body = await response.text()
    expect(body).toContain('SUMMARY:Dimanche de Pâques')
  })

  test('returns 304 on double request with ETag', async ({ request }) => {
    const response1 = await request.get('/api/calendar/bethleem.ics')
    expect(response1.status()).toBe(200)
    const etag = response1.headers().etag
    expect(etag).toBeDefined()

    const response2 = await request.get('/api/calendar/bethleem.ics', {
      headers: {
        'If-None-Match': etag ?? '',
      },
    })
    expect(response2.status()).toBe(304)
  })

  test('rate limiting returns 429 after 60 requests', async ({ request }) => {
    // This test can be flaky if the environment resets the rate limit state between tests.
    // It's designed to run against a persistent KV store.
    for (let i = 0; i < 60; i++) {
      const response = await request.get('/api/calendar/saint-pierre.ics')
      // We don't care about the status of the first 60 requests as long as they don't fail the test runner
      if (response.status() === 429) {
        console.warn(`Rate limit hit prematurely at request ${String(i + 1)}`)
        break
      }
      expect(response.status()).not.toBe(500)
    }

    const response = await request.get('/api/calendar/saint-pierre.ics')
    expect(response.status()).toBe(429)
    expect(response.headers()['retry-after']).toBe('60')
  })
})
