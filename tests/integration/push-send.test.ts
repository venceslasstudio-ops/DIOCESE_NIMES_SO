/**
 * Story 5.2 — Integration : /api/push/send
 */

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

const mockSendPushWithRetry = vi.fn()
vi.mock('@/lib/push/send-with-retry', () => ({
  sendPushWithRetry: (...args: unknown[]) => mockSendPushWithRetry(...args),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

import { POST } from '@/app/api/push/send/route'

describe('POST /api/push/send', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('5 users: 2 subs, 1 archived, 2 notifPref off → 1 destinataire, 1 expired → cleanup', async () => {
    // Mock returns only non-archived users (Payload filters archived in SQL)
    mockPayload.find.mockResolvedValue({
      docs: [
        {
          id: 1,
          pushSubscription: { endpoint: 'a', keys: { p256dh: 'x', auth: 'y' } },
          notifPrefs: { annonces: true },
          archived: false,
        },
        {
          id: 2,
          pushSubscription: { endpoint: 'b', keys: { p256dh: 'x', auth: 'y' } },
          notifPrefs: { annonces: false },
          archived: false,
        },
        { id: 3, pushSubscription: null, notifPrefs: { annonces: true }, archived: false },
        { id: 4, pushSubscription: null, notifPrefs: { annonces: false }, archived: false },
      ],
    })

    mockSendPushWithRetry.mockResolvedValue({
      ok: false,
      reason: 'expired',
      statusCode: 410,
      retriable: false,
    })

    const req = new NextRequest('http://localhost:3000/api/push/send', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer test-cron-token-123456789012345678901234567890',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        payload: { title: 'T', body: 'B' },
        targets: { notifPref: 'annonces' },
      }),
    })

    const res = await POST(req)
    const json = (await res.json()) as {
      total: number
      sent: number
      failed: number
      expired: number
    }

    expect(res.status).toBe(200)
    expect(json.total).toBe(1) // only user 1 has sub + notif on
    expect(json.sent).toBe(0)
    expect(json.failed).toBe(1)
    expect(json.expired).toBe(1)

    // Cleanup for user 1
    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        id: 1,
        data: { pushSubscription: null },
        context: { skipNotificationHook: true },
      }),
    )
  })

  it('retourne 401 sans token', async () => {
    const req = new NextRequest('http://localhost:3000/api/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload: { title: 'T', body: 'B' }, targets: {} }),
    })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })
})
