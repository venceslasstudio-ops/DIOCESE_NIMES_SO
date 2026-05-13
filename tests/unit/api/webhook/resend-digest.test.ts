/**
 * @vitest-environment node
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Mocks ─────────────────────────────────────────────────────────────────

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    RESEND_WEBHOOK_SECRET: 'test-secret',
  })),
}))

const mockFind = vi.fn()
const mockUpdate = vi.fn()
const mockCount = vi.fn()
const mockFindByID = vi.fn()

vi.mock('payload', () => ({
  getPayload: vi.fn(async () => ({
    find: mockFind,
    update: mockUpdate,
    count: mockCount,
    findByID: mockFindByID,
  })),
}))

vi.mock('@/payload.config', () => ({ default: {} }))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

vi.mock('@/lib/newsletter/tokens', () => ({
  hashEmailForLog: vi.fn((e: string) => `hash(${e})`),
}))

// ─── Import après mocks ────────────────────────────────────────────────────

const { POST } = await import('@/app/api/webhook/resend/route')

// ─── Helpers ────────────────────────────────────────────────────────────────

import { createHmac } from 'crypto'

function makeSignedRequest(body: object, secret = 'test-secret') {
  const raw = JSON.stringify(body)
  const sig = 'sha256=' + createHmac('sha256', secret).update(raw).digest('hex')
  return new Request('http://localhost/api/webhook/resend', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'resend-signature': sig },
    body: raw,
  })
}

const DELIVERY = {
  id: 10,
  messageId: 'msg-abc',
  status: 'sent',
  user: 5,
  run: 1,
  sentAt: new Date().toISOString(),
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe('POST /api/webhook/resend — digest delivery tracking', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdate.mockResolvedValue({})
    mockCount.mockResolvedValue({ totalDocs: 0 })
    mockFindByID.mockResolvedValue({ id: 5, notifPrefs: { digestEmail: { enabled: true } } })
  })

  it('rejects requests with invalid signature', async () => {
    const body = { type: 'email.delivered', data: { email_id: 'msg-abc', to: ['u@test.com'] } }
    const raw = JSON.stringify(body)
    const req = new Request('http://localhost/api/webhook/resend', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'resend-signature': 'sha256=invalid' },
      body: raw,
    })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('updates digest delivery status to delivered', async () => {
    mockFind.mockResolvedValueOnce({ docs: [DELIVERY] })
    const req = makeSignedRequest({
      type: 'email.delivered',
      data: { email_id: 'msg-abc', to: ['u@test.com'] },
    })
    await POST(req)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'digest-deliveries',
        data: expect.objectContaining({ status: 'delivered' }),
      }),
    )
  })

  it('updates digest delivery status to opened', async () => {
    mockFind.mockResolvedValueOnce({ docs: [DELIVERY] })
    const req = makeSignedRequest({
      type: 'email.opened',
      data: { email_id: 'msg-abc', to: ['u@test.com'] },
    })
    await POST(req)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'digest-deliveries',
        data: expect.objectContaining({ status: 'opened' }),
      }),
    )
  })

  it('updates digest delivery status to bounced and checks bounce count', async () => {
    mockFind.mockResolvedValueOnce({ docs: [DELIVERY] })
    mockCount.mockResolvedValue({ totalDocs: 1 }) // Only 1 bounce → no disable
    const req = makeSignedRequest({
      type: 'email.bounced',
      data: { email_id: 'msg-abc', to: ['u@test.com'] },
    })
    await POST(req)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'digest-deliveries',
        data: expect.objectContaining({ status: 'bounced' }),
      }),
    )
    // Should NOT have disabled the user (only 1 bounce)
    expect(mockUpdate).not.toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'utilisateurs' }),
    )
  })

  it('disables user digest on 2nd bounce within 30 days', async () => {
    mockFind.mockResolvedValueOnce({ docs: [DELIVERY] })
    mockCount.mockResolvedValue({ totalDocs: 2 }) // 2 bounces → disable
    const req = makeSignedRequest({
      type: 'email.bounced',
      data: { email_id: 'msg-abc', to: ['u@test.com'] },
    })
    await POST(req)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        id: 5,
        data: expect.objectContaining({ emailDigestOptIn: false }),
      }),
    )
  })

  it('disables user immediately on complained event', async () => {
    mockFind.mockResolvedValueOnce({ docs: [DELIVERY] })
    const req = makeSignedRequest({
      type: 'email.complained',
      data: { email_id: 'msg-abc', to: ['u@test.com'] },
    })
    await POST(req)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        id: 5,
        data: expect.objectContaining({ emailDigestOptIn: false }),
      }),
    )
  })

  it('falls through to newsletter-subscriber handling when no digest delivery found', async () => {
    mockFind
      .mockResolvedValueOnce({ docs: [] }) // no digest delivery
      .mockResolvedValueOnce({ docs: [{ id: 20, status: 'confirmed' }] }) // newsletter subscriber
    const req = makeSignedRequest({
      type: 'email.bounced',
      data: { email_id: 'msg-xyz', to: ['sub@test.com'] },
    })
    await POST(req)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'newsletter-subscribers' }),
    )
  })
})
