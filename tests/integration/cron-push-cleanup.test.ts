/**
 * Story 5.2 — Integration : /api/cron/push-cleanup
 */

/* eslint-disable @typescript-eslint/no-unsafe-return */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000'
process.env.DATABASE_URL = 'postgresql://localhost:5432/test'
process.env.PAYLOAD_SECRET = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2'
process.env.CRON_INTERNAL_TOKEN = 'test-cron-token-123456789012345678901234567890'

const { mockPayload } = vi.hoisted(() => ({
  mockPayload: { find: vi.fn(), update: vi.fn().mockResolvedValue({}) },
}))

vi.mock('payload', () => ({
  getPayload: vi.fn().mockResolvedValue(mockPayload),
  buildConfig: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))

const mockSendPush = vi.fn()
vi.mock('@/lib/push/send-push', () => ({
  sendPush: (...args: unknown[]) => mockSendPush(...args),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

import { POST } from '@/app/api/cron/push-cleanup/route'

describe('POST /api/cron/push-cleanup', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('endpoint avec token → 200 { scanned, cleaned }', async () => {
    mockPayload.find.mockResolvedValue({
      docs: [
        { id: 1, pushSubscription: { endpoint: 'a', keys: { p256dh: 'x', auth: 'y' } } },
        { id: 2, pushSubscription: { endpoint: 'b', keys: { p256dh: 'x', auth: 'y' } } },
        { id: 3, pushSubscription: null },
      ],
    })

    mockSendPush
      .mockResolvedValueOnce({ ok: true, statusCode: 201 })
      .mockResolvedValueOnce({ ok: false, reason: 'expired', statusCode: 410, retriable: false })

    const req = new NextRequest('http://localhost:3000/api/cron/push-cleanup', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-cron-token-123456789012345678901234567890' },
    })

    const res = await POST(req)
    const json = (await res.json()) as { scanned: number; cleaned: number; errors: number }

    expect(res.status).toBe(200)
    expect(json.scanned).toBe(2)
    expect(json.cleaned).toBe(1)
    expect(json.errors).toBe(0)

    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        id: 2,
        data: { pushSubscription: null },
        context: { skipNotificationHook: true },
      }),
    )
  })

  it('endpoint sans token → 401', async () => {
    const req = new NextRequest('http://localhost:3000/api/cron/push-cleanup', {
      method: 'POST',
    })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })
})
