import { describe, it, expect, vi, beforeEach } from 'vitest'
import { type NextRequest } from 'next/server'

vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    NEWSLETTER_TOKEN_SECRET: 'test-secret-at-least-32-characters-long',
    NEWSLETTER_IP_SALT: 'test-ip-salt-16ch',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    RESEND_API_KEY: undefined,
  }),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi
    .fn()
    .mockResolvedValue({ allowed: true, retryAfterSeconds: 0, remaining: 4 }),
}))

vi.mock('@/lib/newsletter/send-confirm', () => ({
  sendNewsletterConfirmEmail: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn() },
}))

const mockCreate = vi.fn()
const mockUpdate = vi.fn()
const mockFind = vi.fn()

vi.mock('payload', () => ({
  getPayload: vi.fn().mockResolvedValue({
    find: mockFind,
    create: mockCreate,
    update: mockUpdate,
  }),
}))

vi.mock('@/payload.config', () => ({ default: {} }))

import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { sendNewsletterConfirmEmail } from '@/lib/newsletter/send-confirm'

function makeRequest(body: unknown, ip = '1.2.3.4'): NextRequest {
  return {
    json: () => Promise.resolve(body),
    headers: {
      get: (h: string) => (h === 'cf-connecting-ip' ? ip : null),
    },
    url: 'http://localhost:3000/api/newsletter/subscribe',
  } as unknown as NextRequest
}

describe('POST /api/newsletter/subscribe', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(checkKVRateLimit as ReturnType<typeof vi.fn>).mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 4,
    })
    mockFind.mockResolvedValue({ docs: [] })
    mockCreate.mockResolvedValue({ id: 1 })
    mockUpdate.mockResolvedValue({ id: 1 })
  })

  it('cree un nouvel abonne', async () => {
    const { POST } = await import('@/app/api/newsletter/subscribe/route')
    const req = makeRequest({
      email: 'new@test.com',
      source: 'page newsletter',
      consentChecked: true,
    })
    const res = await POST(req)
    const json = (await res.json()) as { ok: boolean; action: string }

    expect(res.status).toBe(200)
    expect(json).toEqual({ ok: true, action: 'created' })
    expect(mockCreate).toHaveBeenCalledOnce()
    expect(sendNewsletterConfirmEmail).toHaveBeenCalledOnce()
  })

  it('renvoie le mail si email pending_confirmation', async () => {
    mockFind.mockResolvedValue({
      docs: [
        {
          id: 42,
          email: 'existing@test.com',
          status: 'pending_confirmation',
          subscribedAt: new Date().toISOString(),
        },
      ],
    })

    const { POST } = await import('@/app/api/newsletter/subscribe/route')
    const req = makeRequest({
      email: 'existing@test.com',
      source: 'page newsletter',
      consentChecked: true,
    })
    const res = await POST(req)
    const json = (await res.json()) as { ok: boolean; action: string }

    expect(json).toEqual({ ok: true, action: 'resent' })
    expect(mockUpdate).toHaveBeenCalledOnce()
    expect(sendNewsletterConfirmEmail).toHaveBeenCalledOnce()
  })

  it('retourne already_subscribed si confirme', async () => {
    mockFind.mockResolvedValue({
      docs: [
        {
          id: 1,
          email: 'confirmed@test.com',
          status: 'confirmed',
          subscribedAt: new Date().toISOString(),
        },
      ],
    })

    const { POST } = await import('@/app/api/newsletter/subscribe/route')
    const req = makeRequest({
      email: 'confirmed@test.com',
      source: 'page newsletter',
      consentChecked: true,
    })
    const res = await POST(req)
    const json = (await res.json()) as { ok: boolean; action: string }

    expect(json).toEqual({ ok: true, action: 'already_subscribed' })
    expect(mockCreate).not.toHaveBeenCalled()
    expect(sendNewsletterConfirmEmail).not.toHaveBeenCalled()
  })

  it('retourne 422 si email bounced', async () => {
    mockFind.mockResolvedValue({
      docs: [
        {
          id: 1,
          email: 'bounce@test.com',
          status: 'bounced',
          subscribedAt: new Date().toISOString(),
        },
      ],
    })

    const { POST } = await import('@/app/api/newsletter/subscribe/route')
    const req = makeRequest({
      email: 'bounce@test.com',
      source: 'page newsletter',
      consentChecked: true,
    })
    const res = await POST(req)

    expect(res.status).toBe(422)
  })

  it('honeypot rempli retourne 200 silencieux sans creer', async () => {
    const { POST } = await import('@/app/api/newsletter/subscribe/route')
    const req = makeRequest({
      email: 'bot@test.com',
      source: 'page newsletter',
      consentChecked: true,
      website_url: 'http://spam.com',
    })
    const res = await POST(req)
    const json = (await res.json()) as { ok: boolean }

    expect(res.status).toBe(200)
    expect(json.ok).toBe(true)
    expect(mockCreate).not.toHaveBeenCalled()
    expect(sendNewsletterConfirmEmail).not.toHaveBeenCalled()
  })

  it('rate-limit retourne 429', async () => {
    ;(checkKVRateLimit as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      allowed: false,
      retryAfterSeconds: 120,
      remaining: 0,
    })

    const { POST } = await import('@/app/api/newsletter/subscribe/route')
    const req = makeRequest({
      email: 'ratelimited@test.com',
      source: 'page newsletter',
      consentChecked: true,
    })
    const res = await POST(req)

    expect(res.status).toBe(429)
  })

  it('reactive un desabonne', async () => {
    mockFind.mockResolvedValue({
      docs: [
        {
          id: 5,
          email: 'unsub@test.com',
          status: 'unsubscribed',
          subscribedAt: new Date().toISOString(),
        },
      ],
    })

    const { POST } = await import('@/app/api/newsletter/subscribe/route')
    const req = makeRequest({
      email: 'unsub@test.com',
      source: 'page newsletter',
      consentChecked: true,
    })
    const res = await POST(req)
    const json = (await res.json()) as { ok: boolean; action: string }

    expect(json).toEqual({ ok: true, action: 'reactivated' })
    expect(sendNewsletterConfirmEmail).toHaveBeenCalledOnce()
  })

  it('rejette si consentement manquant', async () => {
    const { POST } = await import('@/app/api/newsletter/subscribe/route')
    const req = makeRequest({ email: 'no@test.com', source: 'page newsletter' })
    const res = await POST(req)

    expect(res.status).toBe(422)
  })
})
