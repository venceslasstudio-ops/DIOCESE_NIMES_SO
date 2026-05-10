import { describe, it, expect, vi, beforeEach } from 'vitest'
import { inscrireEvenement } from '@/app/actions/inscrire-evenement'
import * as auth from '@/lib/auth/getCurrentUser'
import * as payloadHMR from '@/lib/payload/getPayloadHMR'
import * as rateLimit from '@/lib/rate-limit/kv'
import * as checkPlaces from '@/lib/inscriptions/check-places'
import type { Utilisateur } from '@/payload-types'
import type { BasePayload } from 'payload'

// Mock dependencies
vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn(),
}))
vi.mock('@/lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn(),
}))
vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn(),
}))
vi.mock('@/lib/inscriptions/check-places', () => ({
  getPlacesRestantes: vi.fn(),
}))
vi.mock('@/lib/email/send-inscription-confirmation', () => ({
  sendInscriptionConfirmation: vi.fn().mockResolvedValue(undefined),
}))
vi.mock('@/lib/env', () => ({
  getEnv: vi.fn().mockReturnValue({
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  }),
}))
vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue({
    get: vi.fn().mockReturnValue('127.0.0.1'),
  }),
}))

describe('inscrireEvenement', () => {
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
      email: 'test@example.com',
    } as unknown as Utilisateur)
  })

  it('devrait valider les entrées avec Zod', async () => {
    const result = await inscrireEvenement({
      evenementId: 1,
      adultes: 0, // Invalide (min 1)
      enfants: 0,
    })
    expect(result).toEqual({ success: false, error: 'Données invalides.' })
  })

  it("devrait rejeter si l'utilisateur n'est pas vérifié", async () => {
    vi.mocked(auth.getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'utilisateur',
      email: 'test@example.com',
    } as unknown as Utilisateur)
    const result = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
    expect(result).toEqual({
      success: false,
      error: 'Votre compte doit être vérifié pour vous inscrire.',
    })
  })

  it('devrait bloquer au rate limit', async () => {
    vi.mocked(rateLimit.checkKVRateLimit).mockResolvedValue({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 60,
    })
    const result = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
    expect(result).toEqual({
      success: false,
      error: 'Trop de tentatives. Réessayez dans 10 minutes.',
    })
  })

  it('devrait bloquer à la 11e tentative (rate limit)', async () => {
    // 10 premières tentatives acceptées
    for (let i = 0; i < 10; i++) {
      vi.mocked(rateLimit.checkKVRateLimit).mockResolvedValueOnce({
        allowed: true,
        remaining: 10 - i - 1,
        retryAfterSeconds: 0,
      })
    }
    // 11e bloquée
    vi.mocked(rateLimit.checkKVRateLimit).mockResolvedValueOnce({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 60,
    })

    const mockPayload = {
      findByID: vi
        .fn()
        .mockResolvedValue({ id: 1, inscriptionActive: true, places: 10, statut: 'published' }),
      find: vi.fn().mockResolvedValue({ totalDocs: 0 }),
      create: vi.fn().mockResolvedValue({ id: 99 }),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)
    vi.mocked(checkPlaces.getPlacesRestantes).mockResolvedValue(5)

    for (let i = 0; i < 10; i++) {
      const r = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
      expect(r.success).toBe(true)
    }

    const result = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
    expect(result).toEqual({
      success: false,
      error: 'Trop de tentatives. Réessayez dans 10 minutes.',
    })
  })

  it('devrait vérifier les places restantes', async () => {
    const mockPayload = {
      findByID: vi
        .fn()
        .mockResolvedValue({ id: 1, inscriptionActive: true, places: 10, statut: 'published' }),
      find: vi.fn().mockResolvedValue({ totalDocs: 0 }),
      create: vi.fn().mockResolvedValue({ id: 99 }),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)
    vi.mocked(checkPlaces.getPlacesRestantes).mockResolvedValue(0) // Plus de places

    const result = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
    expect(result).toEqual({ success: false, error: 'Plus de places disponibles (0 restante).' })
  })

  it('devrait rejeter si inscription en double', async () => {
    const mockPayload = {
      findByID: vi.fn().mockResolvedValue({ id: 1, inscriptionActive: true, statut: 'published' }),
      find: vi.fn().mockResolvedValue({ totalDocs: 1 }), // Déjà inscrit
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)

    const result = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
    expect(result).toEqual({ success: false, error: 'Vous êtes déjà inscrit(e) à cet événement.' })
  })

  it('devrait rejeter adultes=21 (Zod max: 20)', async () => {
    const result = await inscrireEvenement({ evenementId: 1, adultes: 21, enfants: 0 })
    expect(result).toEqual({ success: false, error: 'Données invalides.' })
  })

  it('devrait rejeter si événement annulé', async () => {
    const mockPayload = {
      findByID: vi
        .fn()
        .mockResolvedValue({ id: 1, inscriptionActive: true, places: 10, statut: 'annule' }),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)

    const result = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
    expect(result).toEqual({ success: false, error: 'Cet événement a été annulé.' })
  })

  it('devrait rejeter si événement passé', async () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const mockPayload = {
      findByID: vi.fn().mockResolvedValue({
        id: 1,
        inscriptionActive: true,
        places: 10,
        statut: 'published',
        dateDebut: yesterday.toISOString(),
      }),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)

    const result = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
    expect(result).toEqual({ success: false, error: "L'événement est déjà passé." })
  })

  it("devrait rejeter si l'utilisateur n'est pas connecté", async () => {
    vi.mocked(auth.getCurrentUser).mockResolvedValue(null)
    const result = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
    expect(result).toEqual({ success: false, error: 'Vous devez être connecté.' })
  })

  it('devrait rejeter si inscriptions non ouvertes', async () => {
    const mockPayload = {
      findByID: vi
        .fn()
        .mockResolvedValue({ id: 1, inscriptionActive: false, places: 10, statut: 'published' }),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)

    const result = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
    expect(result).toEqual({
      success: false,
      error: 'Les inscriptions ne sont pas ouvertes pour cet événement.',
    })
  })

  it('devrait inscrire avec succès', async () => {
    const mockPayload = {
      findByID: vi
        .fn()
        .mockResolvedValue({ id: 1, inscriptionActive: true, places: 10, statut: 'published' }),
      find: vi.fn().mockResolvedValue({ totalDocs: 0 }),
      create: vi.fn().mockResolvedValue({ id: 99 }),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)
    vi.mocked(checkPlaces.getPlacesRestantes).mockResolvedValue(5)

    const result = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
    expect(result).toEqual({ success: true, inscriptionId: 99 })
    expect(mockPayload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'inscriptions',
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        data: expect.objectContaining({ adultes: 1, enfants: 0 }),
      }),
    )
  })
})
