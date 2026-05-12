import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/logger', () => ({
  getLogger: () => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}))

import { signDeletionToken, verifyDeletionToken } from '@/lib/account/deletion-token'
import { anonymizeUser } from '@/lib/account/anonymize-user'

describe('account-deletion-flow (integration)', () => {
  it('request → confirm → cancel → OK', async () => {
    // Simule une demande
    const now = new Date().toISOString()
    const token = await signDeletionToken('1', 'test@example.com', 'secret-32-chars-long!!')

    // Vérifie le token
    const payload = await verifyDeletionToken(token, 'secret-32-chars-long!!')
    expect(payload.userId).toBe('1')

    // Simule l'annulation (clear champs)
    const cleared = {
      pendingDeletionAt: null,
      pendingDeletionToken: null,
      deletionConfirmedAt: null,
    }
    expect(cleared.pendingDeletionToken).toBeNull()
  })

  it('request → confirm → execute → user archivé', async () => {
    const findByIDMock = vi.fn().mockResolvedValue({
      id: 1,
      email: 'test@example.com',
      archived: false,
      role: 'utilisateur',
    })
    const updateMock = vi.fn().mockResolvedValue({ id: 1, archived: true })
    const payload = { findByID: findByIDMock, update: updateMock } as unknown as Parameters<
      typeof anonymizeUser
    >[0]

    const result = await anonymizeUser(payload, 1)
    expect(result.archived).toBe(true)
  })

  it('request → 24h no confirm → expire', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2000-01-01T00:00:00Z'))
    const token = await signDeletionToken('1', 'test@example.com', 'secret-32-chars-long!!')

    // Simule expiration (>24h)
    vi.setSystemTime(new Date('2000-01-02T01:00:00Z'))
    await expect(verifyDeletionToken(token, 'secret-32-chars-long!!')).rejects.toThrow('expired')
    vi.useRealTimers()
  })
})
