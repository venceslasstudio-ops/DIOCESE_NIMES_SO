/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { type NextRequest } from 'next/server'
import { createHmac } from 'crypto'

vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    NEWSLETTER_TOKEN_SECRET: 'test-secret-at-least-32-characters-long',
    NEWSLETTER_IP_SALT: 'test-ip-salt-16ch',
    RESEND_WEBHOOK_SECRET: 'webhook-test-secret',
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

function sign(body: string, secret: string) {
  return 'sha256=' + createHmac('sha256', secret).update(body).digest('hex')
}

function makeWebhookRequest(body: unknown, secret = 'webhook-test-secret'): NextRequest {
  const raw = JSON.stringify(body)
  return {
    text: () => Promise.resolve(raw),
    headers: { get: (h: string) => (h === 'resend-signature' ? sign(raw, secret) : null) },
    url: 'http://localhost:3000/api/webhook/resend',
  } as unknown as NextRequest
}

describe('POST /api/webhook/resend', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFind.mockResolvedValue({ docs: [] })
    mockUpdate.mockResolvedValue({ id: 1 })
  })

  it('rejette une signature invalide', async () => {
    const { POST } = await import('@/app/api/webhook/resend/route')
    const raw = JSON.stringify({ type: 'email.bounced', data: { to: ['x@y.com'] } })
    const req = {
      text: () => Promise.resolve(raw),
      headers: { get: (h: string) => (h === 'resend-signature' ? 'sha256=invalidsig' : null) },
      url: 'http://localhost:3000/api/webhook/resend',
    } as unknown as NextRequest

    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('marque le subscriber comme bounced', async () => {
    mockFind.mockResolvedValue({ docs: [{ id: 10, status: 'confirmed', email: 'b@test.com' }] })

    const { POST } = await import('@/app/api/webhook/resend/route')
    const req = makeWebhookRequest({ type: 'email.bounced', data: { to: ['b@test.com'] } })
    const res = await POST(req)

    expect(res.status).toBe(200)
    expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: 'bounced' }),
    }))
  })

  it('desabonne sur complained', async () => {
    mockFind.mockResolvedValue({ docs: [{ id: 11, status: 'confirmed', email: 'c@test.com' }] })

    const { POST } = await import('@/app/api/webhook/resend/route')
    const req = makeWebhookRequest({ type: 'email.complained', data: { to: ['c@test.com'] } })
    await POST(req)

    expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: 'unsubscribed' }),
    }))
  })

  it('ignore les events inconnus', async () => {
    const { POST } = await import('@/app/api/webhook/resend/route')
    const req = makeWebhookRequest({ type: 'email.clicked', data: { to: ['x@test.com'] } })
    const res = await POST(req)

    expect(res.status).toBe(200)
    expect(mockUpdate).not.toHaveBeenCalled()
  })
})
