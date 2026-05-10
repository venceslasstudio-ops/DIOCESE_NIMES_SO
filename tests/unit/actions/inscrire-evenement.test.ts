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

  it("devrait surfacer une erreur lisible quand le trigger SQL refuse l'overbooking", async () => {
    const mockPayload = {
      findByID: vi
        .fn()
        .mockResolvedValue({ id: 1, inscriptionActive: true, places: 2, statut: 'published' }),
      find: vi.fn().mockResolvedValue({ totalDocs: 0 }),
      create: vi
        .fn()
        .mockRejectedValue(
          new Error('pg error: inscriptions_overbooked: capacite 2 depassee pour evenement 1'),
        ),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)
    // Le check applicatif laisse passer (places restantes suffisantes selon snapshot),
    // mais la base refuse l'INSERT en concurrence — c'est ce comportement qui protège.
    vi.mocked(checkPlaces.getPlacesRestantes).mockResolvedValue(2)

    const result = await inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 })
    expect(result).toEqual({ success: false, error: 'Plus de places disponibles.' })
  })

  it("simule N inscriptions concurrentes : la base n'en accepte pas plus que la capacite", async () => {
    // Simule un événement à 3 places + 5 inscriptions concurrentes.
    // Le trigger SQL est modélisé côté mock par un compteur partagé sous lock.
    const CAPACITE = 3
    let pris = 0
    const lock: Promise<void>[] = []

    const tryReserve = async (n: number): Promise<{ id: number }> => {
      // Sérialise : chaque appel attend le précédent (équivalent SELECT FOR UPDATE).
      const previous = Promise.all(lock.slice())
      let release!: () => void
      const guard = new Promise<void>((r) => (release = r))
      lock.push(guard)
      await previous
      try {
        if (pris + n > CAPACITE) {
          throw new Error('inscriptions_overbooked: capacite depassee')
        }
        pris += n
        return { id: pris }
      } finally {
        release()
      }
    }

    const mockPayload = {
      findByID: vi.fn().mockResolvedValue({
        id: 1,
        inscriptionActive: true,
        places: CAPACITE,
        statut: 'published',
      }),
      find: vi.fn().mockResolvedValue({ totalDocs: 0 }),
      create: vi
        .fn()
        .mockImplementation(async (args: { data: { adultes: number } }) =>
          tryReserve(args.data.adultes),
        ),
    }
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)
    vi.mocked(checkPlaces.getPlacesRestantes).mockResolvedValue(CAPACITE)

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        inscrireEvenement({ evenementId: 1, adultes: 1, enfants: 0 }),
      ),
    )
    const accepted = results.filter((r) => r.success)
    const rejected = results.filter((r) => !r.success)
    expect(accepted.length).toBeLessThanOrEqual(CAPACITE)
    expect(accepted.length).toBe(CAPACITE)
    expect(rejected.length).toBe(5 - CAPACITE)
    for (const r of rejected) {
      if ('error' in r) expect(r.error).toBe('Plus de places disponibles.')
    }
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
