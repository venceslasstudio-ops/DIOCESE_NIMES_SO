import { describe, it, expect, vi, beforeEach } from 'vitest'
import { type NextRequest } from 'next/server'

const BASE_DATE = new Date('2026-05-11T10:00:00.000Z')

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

function makeGetRequest(token: string, email: string): NextRequest {
  return {
    url: `http://localhost:3000/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`,
  } as unknown as NextRequest
}

function makePostRequest(body: Record<string, string>, acceptJson = true): NextRequest {
  return {
    url: 'http://localhost:3000/api/newsletter/unsubscribe',
    headers: {
      get: (h: string) => {
        if (h === 'content-type') return 'application/json'
        if (h === 'accept') return acceptJson ? 'application/json' : 'text/html'
        return null
      },
    },
    json: () => Promise.resolve(body),
  } as unknown as NextRequest
}

describe('GET /api/newsletter/unsubscribe', () => {
  it('redirige vers lien-invalide si token/email manquants', async () => {
    const { GET } = await import('@/app/api/newsletter/unsubscribe/route')
    const req = { url: 'http://localhost:3000/api/newsletter/unsubscribe' } as NextRequest
    const res = GET(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('/newsletter/lien-invalide')
  })

  it('redirige vers desabonnement avec token+email en query', async () => {
    const { GET } = await import('@/app/api/newsletter/unsubscribe/route')
    const token = makeConfirmToken('u@test.com', BASE_DATE)
    const req = makeGetRequest(token, 'u@test.com')
    const res = GET(req)
    const location = res.headers.get('location') ?? ''
    expect(location).toContain('/newsletter/desabonnement')
    expect(location).toContain('token=')
    expect(location).toContain('email=')
  })
})

describe('POST /api/newsletter/unsubscribe', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFind.mockResolvedValue({ docs: [] })
    mockUpdate.mockResolvedValue({ id: 1 })
  })

  it('retourne ok:true si subscriber non trouve (idempotent)', async () => {
    mockFind.mockResolvedValue({ docs: [] })
    const { POST } = await import('@/app/api/newsletter/unsubscribe/route')
    const req = makePostRequest({ token: 'anytoken', email: 'none@test.com' })
    const res = await POST(req)
    const json = (await res.json()) as { ok: boolean }
    expect(json.ok).toBe(true)
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it('retourne 400 si token invalide', async () => {
    mockFind.mockResolvedValue({
      docs: [
        { id: 5, email: 'u@test.com', status: 'confirmed', subscribedAt: BASE_DATE.toISOString() },
      ],
    })
    const { POST } = await import('@/app/api/newsletter/unsubscribe/route')
    const req = makePostRequest({ token: 'badtoken12345678901234ab', email: 'u@test.com' })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('applique le desabonnement avec token valide', async () => {
    const token = makeConfirmToken('unsub@test.com', BASE_DATE)
    mockFind.mockResolvedValue({
      docs: [
        {
          id: 6,
          email: 'unsub@test.com',
          status: 'confirmed',
          subscribedAt: BASE_DATE.toISOString(),
        },
      ],
    })
    const { POST } = await import('@/app/api/newsletter/unsubscribe/route')
    const req = makePostRequest({ token, email: 'unsub@test.com' })
    const res = await POST(req)
    const json = (await res.json()) as { ok: boolean }
    expect(json.ok).toBe(true)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'unsubscribed' }),
      }),
    )
  })
})
