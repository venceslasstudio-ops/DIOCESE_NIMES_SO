/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from '@/app/api/push/unsubscribe/route'

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn(),
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(),
  buildConfig: vi.fn(),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn().mockResolvedValue({ allowed: true, retryAfterSeconds: 0, remaining: 4 }),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
  },
}))

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  })),
}))

vi.mock('../../../payload.config', () => ({ default: {} }))

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from 'payload'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

const STORED_ENDPOINT = 'https://fcm.googleapis.com/fcm/send/stored-endpoint'

function makeReq(body?: unknown, origin = 'http://localhost:3000'): Request {
  return new Request('http://localhost:3000/api/push/unsubscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: body ? JSON.stringify(body) : '{}',
  })
}

describe('POST /api/push/unsubscribe', () => {
  let mockPayload: { update: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    vi.clearAllMocks()

    mockPayload = {
      update: vi.fn().mockResolvedValue({}),
    }

    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 'user-1',
      role: 'utilisateur',
      email: 'test@example.com',
      supabase_uid: 'supa-123',
      pushSubscription: { endpoint: STORED_ENDPOINT, keys: { p256dh: 'abc', auth: 'def' } },
    } as any)

    vi.mocked(getPayload).mockResolvedValue(mockPayload as any)

    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 4,
    })
  })

  it('devrait retourner 401 si non authentifié', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await POST(makeReq() as any)
    expect(res.status).toBe(401)
    expect(res.headers.get('Cache-Control')).toBe('no-store, private')
  })

  it('devrait retourner 403 si Origin mismatch', async () => {
    const res = await POST(makeReq(undefined, 'https://evil.com') as any)
    expect(res.status).toBe(403)
    expect(res.headers.get('Cache-Control')).toBe('no-store, private')
  })

  it('devrait désinscrire avec succès (idempotent)', async () => {
    const res = await POST(makeReq() as any)
    expect(res.status).toBe(200)
    const json = (await res.json()) as { ok: boolean }
    expect(json.ok).toBe(true)
    expect(mockPayload.update).toHaveBeenCalledTimes(1)
  })

  it('devrait être idempotent même sans subscription existante', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 'user-1',
      role: 'utilisateur',
      email: 'test@example.com',
      supabase_uid: 'supa-123',
      pushSubscription: null,
    } as any)

    const res = await POST(makeReq() as any)
    expect(res.status).toBe(200)
    const json = (await res.json()) as { ok: boolean }
    expect(json.ok).toBe(true)
    expect(mockPayload.update).toHaveBeenCalledTimes(1)
  })

  it('devrait retourner 409 si endpoint fourni ne correspond pas', async () => {
    const res = await POST(makeReq({ endpoint: 'https://mismatch.com' }) as any)
    expect(res.status).toBe(409)
    expect(res.headers.get('Cache-Control')).toBe('no-store, private')
  })

  it('devrait retourner 429 après dépassement rate-limit', async () => {
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 30,
      remaining: 0,
    })

    const res = await POST(makeReq() as any)
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('30')
    expect(res.headers.get('Cache-Control')).toBe('no-store, private')
  })

  it('devrait retourner 500 en cas d\'erreur serveur', async () => {
    vi.mocked(getPayload).mockRejectedValue(new Error('DB crash'))

    const res = await POST(makeReq() as any)
    expect(res.status).toBe(500)
    expect(res.headers.get('Cache-Control')).toBe('no-store, private')
    const json = (await res.json()) as { error: string }
    expect(json.error).toBe('Erreur interne')
  })
})
