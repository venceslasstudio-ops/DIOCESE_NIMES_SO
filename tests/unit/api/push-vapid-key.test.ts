import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GET } from '@/app/api/push/vapid-public-key/route'

vi.mock('@/lib/push/vapid', () => ({
  getVapidPublicKey: vi.fn(),
}))

import { getVapidPublicKey } from '@/lib/push/vapid'

describe('GET /api/push/vapid-public-key', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('devrait retourner 200 avec la clé publique et headers cache', async () => {
    vi.mocked(getVapidPublicKey).mockReturnValue('BCN4Wz1Jp...test-public-key')
    const res = GET()
    expect(res.status).toBe(200)
    const json = (await res.json()) as { publicKey: string }
    expect(json.publicKey).toBe('BCN4Wz1Jp...test-public-key')
    expect(res.headers.get('Cache-Control')).toContain('public')
    expect(res.headers.get('Cache-Control')).toContain('max-age=3600')
  })

  it('devrait retourner 503 si VAPID non provisionné (jamais 500)', async () => {
    vi.mocked(getVapidPublicKey).mockImplementation(() => {
      throw new Error('VAPID config invalide')
    })
    const res = GET()
    expect(res.status).toBe(503)
    const json = (await res.json()) as { error: string }
    expect(json.error).toBe('push_unavailable')
  })
})
