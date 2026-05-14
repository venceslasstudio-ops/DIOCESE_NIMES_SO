import { describe, it, expect } from 'vitest'

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
const RUN_LIVE = process.env.RUN_LIVE_INTEGRATION === '1'

describe.skipIf(!RUN_LIVE)('Rate limiting public endpoints (live server required)', () => {
  it('/api/intentions-priere retourne != 429 quand sous la limite', async () => {
    const res = await fetch(`${baseUrl}/api/intentions-priere`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intention: 'test rate limit' }),
    })
    expect(res.status).not.toBe(429)
  })
})
