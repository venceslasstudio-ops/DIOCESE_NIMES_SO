/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from '@/app/api/push/subscribe/route'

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

const VALID_SUBSCRIPTION = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/test-endpoint-123',
  keys: {
    // 87 chars base64url (valid p256dh)
    p256dh: 'BLHxR2iQvYyq4z9K1FXGqPnTjLmVwXyZAbCdEfGhIjKlMnOpQrStUvWxYz1234567890abcdefABCDEabcdefgh',
    // 22 chars base64url (valid auth)
    auth: 'dGHY8k7X2Q5X5X5X5X5Xxx',
  },
  expirationTime: null,
}

function makeReq(body: unknown, origin = 'http://localhost:3000'): Request {
  return new Request('http://localhost:3000/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify(body),
  })
}

describe('POST /api/push/subscribe', () => {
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
      pushSubscription: null,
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
    const res = await POST(makeReq({ subscription: VALID_SUBSCRIPTION }) as any)
    expect(res.status).toBe(401)
    expect(res.headers.get('Cache-Control')).toBe('no-store, private')
    const json = (await res.json()) as { error: string }
    expect(json.error).toBe('Non autorisé')
  })

  it('devrait retourner 403 si Origin mismatch', async () => {
    const res = await POST(makeReq({ subscription: VALID_SUBSCRIPTION }, 'https://evil.com') as any)
    expect(res.status).toBe(403)
    expect(res.headers.get('Cache-Control')).toBe('no-store, private')
  })

  it('devrait retourner 400 si endpoint http://', async () => {
    const bad = {
      ...VALID_SUBSCRIPTION,
      endpoint: 'http://insecure.com/push',
    }
    const res = await POST(makeReq({ subscription: bad }) as any)
    expect(res.status).toBe(400)
    expect(res.headers.get('Cache-Control')).toBe('no-store, private')
    const json = (await res.json()) as { error: string; issues?: unknown[] }
    expect(json.error).toBe('Données invalides')
    expect(json.issues).toBeDefined()
  })

  it('devrait retourner 400 si p256dh trop court', async () => {
    const bad = {
      ...VALID_SUBSCRIPTION,
      keys: { ...VALID_SUBSCRIPTION.keys, p256dh: 'short' },
    }
    const res = await POST(makeReq({ subscription: bad }) as any)
    expect(res.status).toBe(400)
    const json = (await res.json()) as { error: string; issues?: unknown[] }
    expect(json.issues).toBeDefined()
  })

  it('devrait retourner 201 created pour premier abonnement', async () => {
    const res = await POST(makeReq({ subscription: VALID_SUBSCRIPTION }) as any)
    expect(res.status).toBe(201)
    const json = (await res.json()) as { ok: boolean; action: string }
    expect(json.ok).toBe(true)
    expect(json.action).toBe('created')
    expect(mockPayload.update).toHaveBeenCalledTimes(1)
  })

  it('devrait retourner 200 unchanged si même endpoint réabonné', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 'user-1',
      role: 'utilisateur',
      email: 'test@example.com',
      supabase_uid: 'supa-123',
      pushSubscription: VALID_SUBSCRIPTION,
    } as any)

    const res = await POST(makeReq({ subscription: VALID_SUBSCRIPTION }) as any)
    expect(res.status).toBe(200)
    const json = (await res.json()) as { ok: boolean; action: string }
    expect(json.ok).toBe(true)
    expect(json.action).toBe('unchanged')
    expect(mockPayload.update).not.toHaveBeenCalled()
  })

  it('devrait retourner 200 updated si endpoint différent', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 'user-1',
      role: 'utilisateur',
      email: 'test@example.com',
      supabase_uid: 'supa-123',
      pushSubscription: {
        ...VALID_SUBSCRIPTION,
        endpoint: 'https://old.endpoint.com/old',
      },
    } as any)

    const res = await POST(makeReq({ subscription: VALID_SUBSCRIPTION }) as any)
    expect(res.status).toBe(200)
    const json = (await res.json()) as { ok: boolean; action: string }
    expect(json.ok).toBe(true)
    expect(json.action).toBe('updated')
    expect(mockPayload.update).toHaveBeenCalledTimes(1)
  })

  it('devrait retourner 429 après dépassement rate-limit', async () => {
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 45,
      remaining: 0,
    })

    const res = await POST(makeReq({ subscription: VALID_SUBSCRIPTION }) as any)
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('45')
    expect(res.headers.get('Cache-Control')).toBe('no-store, private')
  })

  it('devrait retourner 500 en cas d\'erreur serveur', async () => {
    vi.mocked(getPayload).mockRejectedValue(new Error('DB crash'))

    const res = await POST(makeReq({ subscription: VALID_SUBSCRIPTION }) as any)
    expect(res.status).toBe(500)
    expect(res.headers.get('Cache-Control')).toBe('no-store, private')
    const json = (await res.json()) as { error: string }
    expect(json.error).toBe('Erreur interne')
  })

  it('devrait retourner 400 si body JSON invalide', async () => {
    const req = new Request('http://localhost:3000/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3000' },
      body: 'not-json',
    })
    const res = await POST(req as any)
    expect(res.status).toBe(400)
    expect(res.headers.get('Cache-Control')).toBe('no-store, private')
    const json = (await res.json()) as { error: string }
    expect(json.error).toBe('Données invalides')
  })

  it('ne devrait jamais logger un endpoint complet', async () => {
    const { logger } = await import('@/lib/logger')
    await POST(makeReq({ subscription: VALID_SUBSCRIPTION }) as any)

    const infoCalls = vi.mocked(logger.info).mock.calls
    for (const call of infoCalls) {
      const arg = call[0] as Record<string, unknown> | undefined
      if (arg && typeof arg === 'object') {
        const logStr = JSON.stringify(arg)
        expect(logStr).not.toContain(VALID_SUBSCRIPTION.endpoint)
        expect(logStr).not.toContain(VALID_SUBSCRIPTION.keys.p256dh)
        expect(logStr).not.toContain(VALID_SUBSCRIPTION.keys.auth)
      }
    }
  })

  it('devrait logger push_subscription_replaced quand endpoint diffère', async () => {
    const { logger } = await import('@/lib/logger')
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 'user-1',
      role: 'utilisateur',
      email: 'test@example.com',
      supabase_uid: 'supa-123',
      pushSubscription: {
        ...VALID_SUBSCRIPTION,
        endpoint: 'https://old.endpoint.com/old',
      },
    } as any)

    await POST(makeReq({ subscription: VALID_SUBSCRIPTION }) as any)

    const infoCalls = vi.mocked(logger.info).mock.calls
    const replacedCall = infoCalls.find(
      (call) => (call[0] as Record<string, unknown>).op === 'push_subscription_replaced',
    )
    expect(replacedCall).toBeDefined()
  })
})
