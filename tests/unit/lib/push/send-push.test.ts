import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock web-push
const mockSendNotification = vi.fn()
vi.mock('web-push', () => ({
  default: {
    setVapidDetails: vi.fn(),
    sendNotification: (...args: unknown[]) => mockSendNotification(...args),
  },
}))

// Mock vapid.ts
vi.mock('@/lib/push/vapid', () => ({
  getVapidKeys: vi.fn(() => ({
    subject: 'mailto:test@test.com',
    publicKey: 'test-public-key',
    privateKey: 'test-private-key',
  })),
}))

// Mock logger
vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

import { sendPush } from '@/lib/push/send-push'

const subscription = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/test-token',
  keys: {
    p256dh: 'BIPUL36G4P5E6UGX6NPHP4NWR90NV9LPDQ7G9RQQWJQQKMVQ8Q9KIKMQ',
    auth: 'RJU1bGqJgyJ0sVjK3FQ2vA',
  },
}

const payload = {
  title: 'Test',
  body: 'Hello',
}

describe('sendPush', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('happy path 201 → { ok: true, statusCode: 201 }', async () => {
    mockSendNotification.mockResolvedValue({ statusCode: 201 })
    const result = await sendPush(subscription, payload)
    expect(result).toEqual({ ok: true, statusCode: 201 })
  })

  it('410 → { ok: false, reason: "expired", retriable: false }', async () => {
    mockSendNotification.mockRejectedValue({ statusCode: 410 })
    const result = await sendPush(subscription, payload)
    expect(result).toEqual({ ok: false, reason: 'expired', statusCode: 410, retriable: false })
  })

  it('429 + Retry-After → reason "rate-limited", retriable: true, retryAfter: 5', async () => {
    mockSendNotification.mockRejectedValue({ statusCode: 429, headers: { 'retry-after': '5' } })
    const result = await sendPush(subscription, payload)
    expect(result).toEqual({
      ok: false,
      reason: 'rate-limited',
      statusCode: 429,
      retriable: true,
      retryAfter: 5,
    })
  })

  it('413 payload too large → { ok: false, reason: "payload-too-large", retriable: false }', async () => {
    mockSendNotification.mockRejectedValue({ statusCode: 413 })
    const result = await sendPush(subscription, payload)
    expect(result).toEqual({
      ok: false,
      reason: 'payload-too-large',
      statusCode: 413,
      retriable: false,
    })
  })

  it('500 → { ok: false, reason: "server-error", retriable: true }', async () => {
    mockSendNotification.mockRejectedValue({ statusCode: 500 })
    const result = await sendPush(subscription, payload)
    expect(result).toEqual({ ok: false, reason: 'server-error', statusCode: 500, retriable: true })
  })

  it('400 → { ok: false, reason: "invalid", retriable: false }', async () => {
    mockSendNotification.mockRejectedValue({ statusCode: 400 })
    const result = await sendPush(subscription, payload)
    expect(result).toEqual({ ok: false, reason: 'invalid', statusCode: 400, retriable: false })
  })

  it('403 → { ok: false, reason: "invalid", retriable: false }', async () => {
    mockSendNotification.mockRejectedValue({ statusCode: 403 })
    const result = await sendPush(subscription, payload)
    expect(result).toEqual({ ok: false, reason: 'invalid', statusCode: 403, retriable: false })
  })

  it('404 → { ok: false, reason: "expired", retriable: false }', async () => {
    mockSendNotification.mockRejectedValue({ statusCode: 404 })
    const result = await sendPush(subscription, payload)
    expect(result).toEqual({ ok: false, reason: 'expired', statusCode: 404, retriable: false })
  })

  it('network error (ECONNRESET) → { ok: false, reason: "network", retriable: true }', async () => {
    mockSendNotification.mockRejectedValue(new Error('ECONNRESET'))
    const result = await sendPush(subscription, payload)
    expect(result).toEqual({ ok: false, reason: 'network', retriable: true })
  })

  it('timeout → { ok: false, reason: "network", retriable: true }', async () => {
    mockSendNotification.mockRejectedValue(new Error('timeout'))
    const result = await sendPush(subscription, payload)
    expect(result).toEqual({ ok: false, reason: 'network', retriable: true })
  })

  it('VAPID non configuré → { ok: false, reason: "invalid", retriable: false }', async () => {
    // Reset module cache so vapidConfigured is null again
    vi.resetModules()
    const { getVapidKeys } = await import('@/lib/push/vapid')
    vi.mocked(getVapidKeys).mockImplementation(() => {
      throw new Error('VAPID missing')
    })
    const { sendPush: sendPushFresh } = await import('@/lib/push/send-push')
    const result = await sendPushFresh(subscription, payload)
    expect(result).toEqual({ ok: false, reason: 'invalid', retriable: false })
  })

  it('timeout > 10 s → { ok: false, reason: "network", retriable: true }', async () => {
    vi.useFakeTimers()
    mockSendNotification.mockImplementation(
      () =>
        new Promise(() => {
          /* never resolves */
        }),
    )
    const promise = sendPush(subscription, payload)
    await vi.advanceTimersByTimeAsync(11_000)
    const result = await promise
    expect(result).toEqual({ ok: false, reason: 'network', retriable: true })
    vi.useRealTimers()
  })
})
