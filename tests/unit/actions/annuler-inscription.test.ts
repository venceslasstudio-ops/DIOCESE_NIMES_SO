import { describe, it, expect, vi, beforeEach } from 'vitest'
import { annulerInscription } from '@/app/actions/annuler-inscription'
import * as auth from '@/lib/auth/getCurrentUser'
import * as payloadHMR from '@/lib/payload/getPayloadHMR'
import * as rateLimit from '@/lib/rate-limit/kv'
import type { Utilisateur } from '@/payload-types'
import type { BasePayload } from 'payload'

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn(),
}))
vi.mock('@/lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn(),
}))
vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn(),
}))
vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue({
    get: vi.fn().mockReturnValue('127.0.0.1'),
  }),
}))
vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
  },
}))

describe('annulerInscription', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(rateLimit.checkKVRateLimit).mockResolvedValue({
      allowed: true,
      remaining: 9,
      retryAfterSeconds: 0,
    })
    vi.mocked(auth.getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'utilisateur-verifie',
    } as unknown as Utilisateur)
  })

  it("devrait annuler l'inscription si propriétaire", async () => {
    const mockPayload = {
      findByID: vi.fn().mockResolvedValue({ id: 99, utilisateur: 1, statut: 'active' }),
      update: vi.fn().mockResolvedValue(true),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)

    const result = await annulerInscription({ inscriptionId: 99 })
    expect(result).toEqual({ success: true })
    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'inscriptions',
        id: 99,
        data: { statut: 'annulee' },
      }),
    )
  })

  it('devrait rejeter si non autorisé (pas propriétaire)', async () => {
    const mockPayload = {
      findByID: vi.fn().mockResolvedValue({ id: 99, utilisateur: 2, statut: 'active' }), // Appartient à user 2
      update: vi.fn(),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)

    const result = await annulerInscription({ inscriptionId: 99 })
    expect(result).toEqual({ success: false, error: 'Non autorisé.' })
    expect(mockPayload.update).not.toHaveBeenCalled()
  })

  it('devrait autoriser si super-admin même non propriétaire', async () => {
    vi.mocked(auth.getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'super-admin',
    } as unknown as Utilisateur)
    const mockPayload = {
      findByID: vi.fn().mockResolvedValue({ id: 99, utilisateur: 2, statut: 'active' }),
      update: vi.fn().mockResolvedValue(true),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)

    const result = await annulerInscription({ inscriptionId: 99 })
    expect(result).toEqual({ success: true })
  })

  it('devrait retourner erreur si déjà annulée', async () => {
    const mockPayload = {
      findByID: vi.fn().mockResolvedValue({ id: 99, utilisateur: 1, statut: 'annulee' }),
      update: vi.fn(),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)

    const result = await annulerInscription({ inscriptionId: 99 })
    expect(result).toEqual({ success: false, error: 'Cette inscription est déjà annulée.' })
  })
})
