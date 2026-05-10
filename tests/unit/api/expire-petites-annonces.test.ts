/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

process.env.CRON_SECRET = 'test-cron-secret-123456789012345678901234567890'
process.env.DATABASE_URL = 'postgresql://localhost:5432/test'
process.env.PAYLOAD_SECRET = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2'

import { GET } from '@/app/api/crons/expire-petites-annonces/route'

const { mockPayload } = vi.hoisted(() => ({
  mockPayload: { find: vi.fn(), update: vi.fn() },
}))

vi.mock('@/lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn().mockResolvedValue(mockPayload),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn().mockReturnValue({
    CRON_SECRET: 'test-cron-secret-123456789012345678901234567890',
  }),
}))

describe('GET /api/crons/expire-petites-annonces', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('retourne 401 sans authorization header', async () => {
    const req = new Request('http://localhost/api/crons/expire-petites-annonces')
    const res = await GET(req)
    expect(res.status).toBe(401)
  })

  it('retourne 401 avec mauvais secret', async () => {
    const req = new Request('http://localhost/api/crons/expire-petites-annonces', {
      headers: { Authorization: 'Bearer wrong-secret' },
    })
    const res = await GET(req)
    expect(res.status).toBe(401)
  })

  it('expire les annonces dépassées avec succès', async () => {
    vi.mocked(mockPayload.find).mockResolvedValue({
      docs: [{ id: 1 }, { id: 2 }],
      totalDocs: 2,
    })

    const req = new Request('http://localhost/api/crons/expire-petites-annonces', {
      headers: { Authorization: 'Bearer test-cron-secret-123456789012345678901234567890' },
    })

    const res = await GET(req)
    expect(res.status).toBe(200)

    const body = (await res.json()) as { expired: number }
    expect(body.expired).toBe(2)
    expect(mockPayload.update).toHaveBeenCalledTimes(2)
  })

  it('retourne 0 quand aucune annonce à expirer', async () => {
    vi.mocked(mockPayload.find).mockResolvedValue({
      docs: [],
      totalDocs: 0,
    })

    const req = new Request('http://localhost/api/crons/expire-petites-annonces', {
      headers: { Authorization: 'Bearer test-cron-secret-123456789012345678901234567890' },
    })

    const res = await GET(req)
    const body = (await res.json()) as { expired: number }
    expect(body.expired).toBe(0)
  })
})
