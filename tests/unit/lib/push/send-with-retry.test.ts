import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock send-push
const mockSendPush = vi.fn()
vi.mock('@/lib/push/send-push', () => ({
  sendPush: (...args: unknown[]) => mockSendPush(...args),
}))

// Mock logger
vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

import { sendPushWithRetry } from '@/lib/push/send-with-retry'

const subscription = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/test-token',
  keys: {
    p256dh: 'BIPUL36G4P5E6UGX6NPHP4NWR90NV9LPDQ7G9RQQWJQQKMVQ8Q9KIKMQ',
    auth: 'RJU1bGqJgyJ0sVjK3FQ2vA',
  },
}

const payload = { title: 'Test', body: 'Hello' }

describe('sendPushWithRetry', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  it('succeed on first attempt → no retry', async () => {
    mockSendPush.mockResolvedValue({ ok: true, statusCode: 201 })
    const result = await sendPushWithRetry(subscription, payload)
    expect(result).toEqual({ ok: true, statusCode: 201, retries: 0 })
    expect(mockSendPush).toHaveBeenCalledTimes(1)
  })

  it('3 retries respected (max 4 total calls)', async () => {
    mockSendPush
      .mockResolvedValueOnce({
        ok: false,
        reason: 'server-error',
        statusCode: 500,
        retriable: true,
      })
      .mockResolvedValueOnce({
        ok: false,
        reason: 'server-error',
        statusCode: 500,
        retriable: true,
      })
      .mockResolvedValueOnce({
        ok: false,
        reason: 'server-error',
        statusCode: 500,
        retriable: true,
      })
      .mockResolvedValueOnce({ ok: true, statusCode: 201 })

    const promise = sendPushWithRetry(subscription, payload)
    await vi.advanceTimersByTimeAsync(30_000)
    const result = await promise
    expect(result).toEqual({ ok: true, statusCode: 201, retries: 3 })
    expect(mockSendPush).toHaveBeenCalledTimes(4)
  })

  it('retriable: false → 0 retry', async () => {
    mockSendPush.mockResolvedValue({
      ok: false,
      reason: 'expired',
      statusCode: 410,
      retriable: false,
    })
    const result = await sendPushWithRetry(subscription, payload)
    expect(result).toEqual({
      ok: false,
      reason: 'expired',
      statusCode: 410,
      retriable: false,
      retries: 0,
    })
    expect(mockSendPush).toHaveBeenCalledTimes(1)
  })

  it('all retries exhausted → return last failure', async () => {
    mockSendPush.mockResolvedValue({
      ok: false,
      reason: 'server-error',
      statusCode: 500,
      retriable: true,
    })
    const promise = sendPushWithRetry(subscription, payload)
    await vi.advanceTimersByTimeAsync(30_000)
    const result = await promise
    expect(result.ok).toBe(false)
    expect(mockSendPush).toHaveBeenCalledTimes(4) // initial + 3 retries
  })

  it('backoff increases with each retry', async () => {
    const delays: number[] = []
    mockSendPush
      .mockResolvedValueOnce({
        ok: false,
        reason: 'server-error',
        statusCode: 500,
        retriable: true,
      })
      .mockResolvedValueOnce({
        ok: false,
        reason: 'server-error',
        statusCode: 500,
        retriable: true,
      })
      .mockResolvedValueOnce({ ok: true, statusCode: 201 })

    // Spy on setTimeout to capture delays
    const origSetTimeout = globalThis.setTimeout
    vi.stubGlobal('setTimeout', (cb: () => void, ms?: number) => {
      if (ms !== undefined) delays.push(ms)
      return origSetTimeout(cb, 0)
    })

    const promise = sendPushWithRetry(subscription, payload)
    await vi.advanceTimersByTimeAsync(30_000)
    await promise

    expect(delays.length).toBe(2)
    // First delay should be around 1000ms ±20%, second around 4000ms ±20%
    expect(delays[0]).toBeGreaterThanOrEqual(800)
    expect(delays[0]).toBeLessThanOrEqual(1200)
    expect(delays[1]).toBeGreaterThanOrEqual(3200)
    expect(delays[1]).toBeLessThanOrEqual(4800)

    vi.unstubAllGlobals()
  })

  it('respects Retry-After header (clamp max 60s)', async () => {
    const delays: number[] = []
    mockSendPush
      .mockResolvedValueOnce({
        ok: false,
        reason: 'rate-limited',
        statusCode: 429,
        retriable: true,
        retryAfter: 3,
      })
      .mockResolvedValueOnce({ ok: true, statusCode: 201 })

    const origSetTimeout = globalThis.setTimeout
    vi.stubGlobal('setTimeout', (cb: () => void, ms?: number) => {
      if (ms !== undefined) delays.push(ms)
      return origSetTimeout(cb, 0)
    })

    const promise = sendPushWithRetry(subscription, payload)
    await vi.advanceTimersByTimeAsync(30_000)
    await promise

    expect(delays.length).toBe(1)
    // 3s * jitter(0.8..1.2) → 2400..3600ms
    expect(delays[0]).toBeGreaterThanOrEqual(2400)
    expect(delays[0]).toBeLessThanOrEqual(3600)

    vi.unstubAllGlobals()
  })
})
