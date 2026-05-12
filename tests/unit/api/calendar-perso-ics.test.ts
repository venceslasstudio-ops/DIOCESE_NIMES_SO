import { describe, it, expect, vi } from 'vitest'

// Définir les variables d'environnement avant d'importer les modules qui les utilisent
process.env.DATABASE_URL = 'postgresql://localhost:5432/test'
process.env.PAYLOAD_SECRET = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2'
process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000'

vi.mock('@/lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn(),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi
    .fn()
    .mockResolvedValue({ allowed: true, remaining: 59, retryAfterSeconds: 0 }),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

import { GET } from '@/app/api/calendar/perso/[token]/route'
import { getPayload } from '@/lib/payload/getPayloadHMR'
const mockGetPayload = getPayload as unknown as ReturnType<typeof vi.fn>

function makeRequest(token: string) {
  return new Request(`http://localhost/api/calendar/perso/${token}.ics`)
}

describe('/api/calendar/perso/[token].ics', () => {
  it('retourne 404 pour un token inconnu', async () => {
    mockGetPayload.mockResolvedValue({
      find: vi.fn().mockResolvedValue({ docs: [] }),
    })
    const req = makeRequest('inconnu123')
    const res = await GET(req, { params: Promise.resolve({ token: 'inconnu123' }) })
    expect(res.status).toBe(404)
  })

  it('retourne 404 pour un token révoqué', async () => {
    // Le route filtre déjà revoked:false, donc un token révoqué retourne docs:[]
    mockGetPayload.mockResolvedValue({
      find: vi.fn().mockResolvedValue({ docs: [] }),
    })
    const req = makeRequest('revoked1')
    const res = await GET(req, { params: Promise.resolve({ token: 'revoked1' }) })
    expect(res.status).toBe(404)
  })

  it('retourne 200 + body iCal pour un token valide', async () => {
    mockGetPayload.mockResolvedValue({
      find: vi.fn().mockResolvedValue({
        docs: [
          {
            id: 1,
            token: 'validtoken1234567890123456789012',
            revoked: false,
            sources: {
              version: 1,
              paroisses: [],
              types: [],
              liturgique: false,
              inscriptions: false,
            },
            user: 42,
            lastAccessedAt: null,
          },
        ],
      }),
      update: vi.fn().mockResolvedValue({}),
    })
    const req = makeRequest('validtoken1234567890123456789012')
    const res = await GET(req, {
      params: Promise.resolve({ token: 'validtoken1234567890123456789012' }),
    })
    expect(res.status).toBe(200)
    const body = await res.text()
    expect(body).toContain('BEGIN:VCALENDAR')
    expect(body).toContain('END:VCALENDAR')
    expect(res.headers.get('Content-Type')).toBe('text/calendar; charset=utf-8')
    expect(res.headers.get('Cache-Control')).toContain('private')
  })

  it('retourne 429 si rate-limit dépassé', async () => {
    const { checkKVRateLimit } = await import('@/lib/rate-limit/kv')
    vi.mocked(checkKVRateLimit).mockResolvedValueOnce({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 60,
    })

    mockGetPayload.mockResolvedValue({
      find: vi.fn().mockResolvedValue({
        docs: [
          {
            id: 1,
            token: 'validtoken1234567890123456789012',
            revoked: false,
            sources: {
              version: 1,
              paroisses: [],
              types: [],
              liturgique: false,
              inscriptions: false,
            },
            user: 42,
            lastAccessedAt: null,
          },
        ],
      }),
    })

    const req = makeRequest('validtoken1234567890123456789012')
    const res = await GET(req, {
      params: Promise.resolve({ token: 'validtoken1234567890123456789012' }),
    })
    expect(res.status).toBe(429)
  })
})
