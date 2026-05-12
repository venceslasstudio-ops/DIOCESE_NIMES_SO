import { describe, it, expect, vi, beforeEach } from 'vitest'
import { type NextRequest } from 'next/server'

const BASE_DATE = new Date(Date.now() - 6 * 3600 * 1000) // 6h ago, within 24h window
const VALID_TOKEN = '12345678901234567890abcd' // will be replaced by makeConfirmToken

vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    NEWSLETTER_TOKEN_SECRET: 'test-secret-at-least-32-characters-long',
    NEWSLETTER_IP_SALT: 'test-ip-salt-16ch',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  }),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn() },
}))

const mockFind = vi.fn()
const mockUpdate = vi.fn()

vi.mock('payload', () => ({
  getPayload: vi.fn().mockResolvedValue({ find: mockFind, update: mockUpdate }),
}))

vi.mock('@/payload.config', () => ({ default: {} }))

import { makeConfirmToken } from '@/lib/newsletter/tokens'

function makeConfirmRequest(token: string, email: string): NextRequest {
  return {
    url: `http://localhost:3000/api/newsletter/confirm?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`,
  } as unknown as NextRequest
}

describe('GET /api/newsletter/confirm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFind.mockResolvedValue({ docs: [] })
    mockUpdate.mockResolvedValue({ id: 1 })
  })

  it('redirige vers lien-invalide si token/email manquants', async () => {
    const { GET } = await import('@/app/api/newsletter/confirm/route')
    const req = { url: 'http://localhost:3000/api/newsletter/confirm' } as NextRequest
    const res = await GET(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('/newsletter/lien-invalide')
  })

  it('redirige vers lien-invalide si subscriber inconnu', async () => {
    mockFind.mockResolvedValue({ docs: [] })
    const { GET } = await import('@/app/api/newsletter/confirm/route')
    const req = makeConfirmRequest('sometoken', 'unknown@test.com')
    const res = await GET(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('/newsletter/lien-invalide')
  })

  it('redirige vers deja-inscrit si status confirmed', async () => {
    mockFind.mockResolvedValue({
      docs: [
        { id: 1, email: 'c@test.com', status: 'confirmed', subscribedAt: BASE_DATE.toISOString() },
      ],
    })
    const { GET } = await import('@/app/api/newsletter/confirm/route')
    const req = makeConfirmRequest('anytoken', 'c@test.com')
    const res = await GET(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('/newsletter/deja-inscrit')
  })

  it('redirige vers lien-invalide si token expire (>24h)', async () => {
    const oldDate = new Date(Date.now() - 25 * 3600 * 1000)
    const token = makeConfirmToken('expired@test.com', oldDate)
    mockFind.mockResolvedValue({
      docs: [
        {
          id: 2,
          email: 'expired@test.com',
          status: 'pending_confirmation',
          subscribedAt: oldDate.toISOString(),
        },
      ],
    })
    const { GET } = await import('@/app/api/newsletter/confirm/route')
    const req = makeConfirmRequest(token, 'expired@test.com')
    const res = await GET(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('/newsletter/lien-invalide')
  })

  it('confirme et redirige vers confirmation-reussie avec un token valide', async () => {
    const token = makeConfirmToken('valid@test.com', BASE_DATE)
    mockFind.mockResolvedValue({
      docs: [
        {
          id: 3,
          email: 'valid@test.com',
          status: 'pending_confirmation',
          subscribedAt: BASE_DATE.toISOString(),
        },
      ],
    })
    const { GET } = await import('@/app/api/newsletter/confirm/route')
    const req = makeConfirmRequest(token, 'valid@test.com')
    const res = await GET(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('/newsletter/confirmation-reussie')
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'confirmed' }),
      }),
    )
  })

  it('redirige vers lien-invalide si token invalide', async () => {
    mockFind.mockResolvedValue({
      docs: [
        {
          id: 4,
          email: 'test@test.com',
          status: 'pending_confirmation',
          subscribedAt: BASE_DATE.toISOString(),
        },
      ],
    })
    const { GET } = await import('@/app/api/newsletter/confirm/route')
    const req = makeConfirmRequest('wrongtoken12345678901234', 'test@test.com')
    const res = await GET(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('/newsletter/lien-invalide')
    expect(mockUpdate).not.toHaveBeenCalled()
  })
})
