/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

import { publierPetiteAnnonce } from '@/app/actions/publier-petite-annonce'
import * as auth from '@/lib/auth/getCurrentUser'
import * as payloadHMR from '@/lib/payload/getPayloadHMR'
import * as rateLimit from '@/lib/rate-limit/kv'
import type { Utilisateur, PetitesAnnonce } from '@/payload-types'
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

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue({
    get: vi.fn().mockReturnValue('127.0.0.1'),
  }),
}))

describe('publierPetiteAnnonce', () => {
  const mockPayload = {
    create: vi.fn(),
    find: vi.fn(),
  } as unknown as BasePayload

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(rateLimit.checkKVRateLimit).mockResolvedValue({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    })
    vi.mocked(auth.getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'utilisateur-verifie',
      email: 'test@example.com',
      paroisse: 2,
    } as unknown as Utilisateur)
    vi.mocked(payloadHMR.getPayload).mockResolvedValue(mockPayload)
    // Mock paroisse lookup quand paroisse est un slug string
    vi.mocked(mockPayload.find).mockResolvedValue({
      docs: [{ id: 2, slug: 'bethleem', nom: 'Bethléem' }],
      totalDocs: 1,
    } as never)
  })

  it('recherche un utilisateur non connecté', async () => {
    vi.mocked(auth.getCurrentUser).mockResolvedValue(null)
    const result = await publierPetiteAnnonce({
      titre: 'Test',
      description: 'Description test',
      categorie: 'don',
      paroisse: '2',
      dateExpiration: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
    })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error).toBe('Vous devez être connecté.')
  })

  it('rejette un utilisateur non vérifié', async () => {
    vi.mocked(auth.getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'utilisateur',
      email: 'test@example.com',
    } as unknown as Utilisateur)

    const result = await publierPetiteAnnonce({
      titre: 'Test',
      description: 'Description test',
      categorie: 'don',
      paroisse: '2',
      dateExpiration: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('Votre compte doit être vérifié pour publier.')
    }
  })

  it('rate limit après 2 publications/heure', async () => {
    vi.mocked(rateLimit.checkKVRateLimit).mockResolvedValue({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 1800,
    })

    const result = await publierPetiteAnnonce({
      titre: 'Test',
      description: 'Description test',
      categorie: 'don',
      paroisse: '2',
      dateExpiration: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
    })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error).toContain('Trop de publications')
  })

  it('crée une petite annonce avec succès', async () => {
    vi.mocked(mockPayload.create).mockResolvedValue({
      id: 42,
      statut: 'en_attente',
    } as unknown as PetitesAnnonce)

    const result = await publierPetiteAnnonce({
      titre: 'Don de livres',
      description: 'Je donne des livres de spiritualité.',
      categorie: 'don',
      prix: null,
      paroisse: '2',
      dateExpiration: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
      image: null,
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.statut).toBe('en_attente')
      expect(result.id).toBe(42)
    }
    expect(mockPayload.create).toHaveBeenCalledTimes(1)
  })

  it('résout un slug de paroisse en ID avant création', async () => {
    vi.mocked(mockPayload.create).mockResolvedValue({
      id: 43,
      statut: 'en_attente',
    } as unknown as PetitesAnnonce)

    const result = await publierPetiteAnnonce({
      titre: 'Test slug',
      description: 'Description avec slug paroisse',
      categorie: 'don',
      paroisse: 'bethleem',
      dateExpiration: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
    })

    expect(result.success).toBe(true)
    expect(mockPayload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'paroisses',
        where: { slug: { equals: 'bethleem' } },
      }),
    )
  })
})
