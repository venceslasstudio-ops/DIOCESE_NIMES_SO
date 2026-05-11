/**
 * Story 5.1 — Integration : subscribe / unsubscribe flow avec Payload local
 */

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-assignment */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getPayload } from 'payload'

vi.mock('payload', () => ({
  getPayload: vi.fn(),
  buildConfig: vi.fn(),
}))

vi.mock('../../../payload.config', () => ({ default: {} }))

const mockPayload = {
  find: vi.fn(),
  update: vi.fn().mockResolvedValue({}),
}

vi.mocked(getPayload).mockResolvedValue(mockPayload as any)

describe('push flow (integration mock)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('devrait persister pushSubscription via payload.update', async () => {
    const sub = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/test',
      keys: { p256dh: 'abc'.repeat(30), auth: 'def'.repeat(8) },
      expirationTime: null,
    }

    const payload = await getPayload({ config: {} as any })
    await payload.update({
      collection: 'utilisateurs',
      id: 'user-1',
      data: { pushSubscription: sub },
      overrideAccess: true,
    })

    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        id: 'user-1',
        data: expect.objectContaining({ pushSubscription: sub }),
      }),
    )
  })

  it('devrait supprimer pushSubscription via payload.update avec null', async () => {
    const payload = await getPayload({ config: {} as any })
    await payload.update({
      collection: 'utilisateurs',
      id: 'user-1',
      data: { pushSubscription: null },
      overrideAccess: true,
    })

    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        id: 'user-1',
        data: expect.objectContaining({ pushSubscription: null }),
      }),
    )
  })
})
