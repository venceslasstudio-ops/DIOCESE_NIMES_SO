import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/logger', () => ({
  getLogger: () => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}))

import { anonymizeUser } from '@/lib/account/anonymize-user'

describe('anonymize-user', () => {
  it('updates user with anonymized fields', async () => {
    const updateMock = vi.fn().mockResolvedValue({ id: 1 })
    const findByIDMock = vi.fn().mockResolvedValue({ id: 1, archived: false, role: 'utilisateur' })
    const payload = { update: updateMock, findByID: findByIDMock } as unknown as Parameters<
      typeof anonymizeUser
    >[0]

    await anonymizeUser(payload, 1)

    expect(updateMock).toHaveBeenCalledOnce()
    const call = updateMock.mock.calls[0]![0] as {
      collection: string
      data: Record<string, unknown>
    }
    expect(call.collection).toBe('utilisateurs')
    expect(call.data.nom).toBe('Utilisateur supprimé')
    expect(call.data.email).toMatch(/^deleted-1-/)
    expect(call.data.photoUrl).toBeNull()
    expect(call.data.archived).toBe(true)
    expect(call.data.emailDigestOptIn).toBe(false)
    expect(call.data.paroissesContrib).toEqual([])
    expect(call.data.pushSubscription).toBeNull()
    expect(call.data.notifPrefs).toBeNull()
    expect(call.data.privacyPrefs).toBeNull()
    expect(call.data.appearancePrefs).toBeNull()
    expect(call.data.verifie).toBe(false)
  })

  it('throws if user is super-admin', async () => {
    const findByIDMock = vi.fn().mockResolvedValue({ id: 1, archived: false, role: 'super-admin' })
    const payload = { findByID: findByIDMock } as unknown as Parameters<typeof anonymizeUser>[0]

    await expect(anonymizeUser(payload, 1)).rejects.toThrow('super-admin')
  })

  it('returns existing user if already archived (idempotence)', async () => {
    const findByIDMock = vi.fn().mockResolvedValue({ id: 1, archived: true, role: 'utilisateur' })
    const payload = { findByID: findByIDMock } as unknown as Parameters<typeof anonymizeUser>[0]

    const result = await anonymizeUser(payload, 1)
    expect(result.archived).toBe(true)
  })

  it('throws if user not found', async () => {
    const findByIDMock = vi.fn().mockResolvedValue(undefined)
    const payload = { findByID: findByIDMock } as unknown as Parameters<typeof anonymizeUser>[0]

    await expect(anonymizeUser(payload, 1)).rejects.toThrow('introuvable')
  })
})
