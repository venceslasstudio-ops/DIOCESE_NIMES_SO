import { expect, test } from '@playwright/test'

/**
 * Smoke — Endpoint ICS NDE retourne 200 + VCALENDAR.
 * Tag @smoke pour filtrage en CI post-deploy prod.
 */
test.describe('Smoke — ICS Endpoint @smoke', () => {
  test('/api/calendar/nde.ics retourne 200 et VCALENDAR', async ({ request }) => {
    const response = await request.get('/api/calendar/nde.ics')
    expect(response.status()).toBe(200)

    const contentType = response.headers()['content-type']
    expect(contentType).toContain('text/calendar')

    const body = await response.text()
    expect(body).toContain('BEGIN:VCALENDAR')
    expect(body).toContain('END:VCALENDAR')
  })
})
