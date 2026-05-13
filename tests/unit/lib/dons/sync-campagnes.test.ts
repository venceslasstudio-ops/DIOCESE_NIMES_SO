import { describe, it, expect, vi, beforeEach } from 'vitest'

process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000'
process.env.DATABASE_URL = 'postgresql://localhost:5432/test'
process.env.PAYLOAD_SECRET = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2'
process.env.CRON_INTERNAL_TOKEN = 'test-cron-token-123456789012345678901234567890'

const { mockPayload } = vi.hoisted(() => ({
  mockPayload: {
    find: vi.fn(),
    create: vi.fn().mockResolvedValue({}),
    update: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('payload', () => ({
  getPayload: vi.fn().mockResolvedValue(mockPayload),
  buildConfig: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({})),
}))

const { mockProvider } = vi.hoisted(() => ({
  mockProvider: {
    name: 'api' as 'api' | 'scraping' | 'noop',
    fetchActiveCampagnes: vi.fn(),
    healthCheck: vi.fn(),
  },
}))

vi.mock('@/lib/dons/providers/get-provider', () => ({
  getProvider: vi.fn(() => mockProvider),
}))

import { syncCampagnes } from '@/lib/dons/sync-campagnes'

describe('lib/dons/sync-campagnes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Circuit breaker : retourne un historique vide (breaker fermé). Le
    // sync ne va donc PAS court-circuiter. Consommé en premier par
    // `evaluateCircuitBreaker` avant les autres `find` du test.
    mockPayload.find.mockResolvedValueOnce({ docs: [] })
  })

  it('creates new campagnes from source', async () => {
    mockPayload.find.mockResolvedValueOnce({ docs: [] }) // aucune existante
    mockProvider.fetchActiveCampagnes.mockResolvedValue([
      {
        externalId: 'ext-1',
        titre: 'Campagne test',
        slug: 'campagne-test',
        resume: 'Un résumé de test',
        urlOfficielle: 'https://donnons-gard-catholique.fr/test',
        categorie: 'mission',
        priorite: 1,
      },
    ])

    const result = await syncCampagnes({ payload: mockPayload as never, reason: 'cron' })

    expect(result.created).toBe(1)
    expect(result.updated).toBe(0)
    expect(result.deactivated).toBe(0)
    expect(result.errors).toBe(0)
    expect(mockPayload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'campagnes-donations-cache',
        data: expect.objectContaining({
          externalId: 'ext-1',
          titre: 'Campagne test',
          statut: 'active',
        }),
        overrideAccess: true,
      }),
    )
  })

  it('updates existing campagne when data changed', async () => {
    mockPayload.find.mockResolvedValueOnce({
      docs: [
        {
          id: 1,
          externalId: 'ext-1',
          slug: 'campagne-test',
          titre: 'Ancien titre',
          resume: 'Ancien résumé',
          urlOfficielle: 'https://donnons-gard-catholique.fr/test',
          imageUrl: null,
          montantCible: null,
          montantCollecte: null,
          dateDebut: null,
          dateFin: null,
          categorie: 'mission',
          priorite: 0,
          statut: 'active',
          lastFetchedAt: null,
        },
      ],
    })
    mockProvider.fetchActiveCampagnes.mockResolvedValue([
      {
        externalId: 'ext-1',
        titre: 'Nouveau titre',
        slug: 'campagne-test',
        resume: 'Nouveau résumé',
        urlOfficielle: 'https://donnons-gard-catholique.fr/test',
        categorie: 'mission',
        priorite: 0,
      },
    ])

    const result = await syncCampagnes({ payload: mockPayload as never, reason: 'cron' })

    expect(result.created).toBe(0)
    expect(result.updated).toBe(1)
    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'campagnes-donations-cache',
        id: 1,
        data: expect.objectContaining({
          titre: 'Nouveau titre',
          statut: 'active',
        }),
        overrideAccess: true,
      }),
    )
  })

  it('deactivates campagnes absent from source', async () => {
    mockPayload.find.mockResolvedValueOnce({
      docs: [
        {
          id: 1,
          externalId: 'ext-gone',
          slug: 'gone',
          titre: 'Gone',
          resume: 'Gone',
          urlOfficielle: 'https://donnons-gard-catholique.fr/gone',
          imageUrl: null,
          montantCible: null,
          montantCollecte: null,
          dateDebut: null,
          dateFin: null,
          categorie: 'autre',
          priorite: 0,
          statut: 'active',
          lastFetchedAt: null,
        },
      ],
    })
    mockProvider.fetchActiveCampagnes.mockResolvedValue([])

    const result = await syncCampagnes({ payload: mockPayload as never, reason: 'cron' })

    expect(result.deactivated).toBe(1)
    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        data: expect.objectContaining({
          statut: 'terminee',
        }),
        overrideAccess: true,
      }),
    )
  })

  it('does not touch cache when source is down (degradation)', async () => {
    mockPayload.find.mockResolvedValueOnce({ docs: [] })
    mockProvider.fetchActiveCampagnes.mockRejectedValue(new Error('Network error'))

    const result = await syncCampagnes({ payload: mockPayload as never, reason: 'cron' })

    expect(result.errors).toBe(1)
    expect(result.fetched).toBe(0)
    expect(mockPayload.create).not.toHaveBeenCalled()
    expect(mockPayload.update).not.toHaveBeenCalled()
  })

  it('rejects URLs outside whitelist', async () => {
    mockPayload.find.mockResolvedValueOnce({ docs: [] })
    mockProvider.fetchActiveCampagnes.mockResolvedValue([
      {
        externalId: 'bad',
        titre: 'Bad',
        slug: 'bad',
        resume: 'Bad',
        urlOfficielle: 'https://evil.com/phishing',
        categorie: 'autre',
        priorite: 0,
      },
    ])

    const result = await syncCampagnes({ payload: mockPayload as never, reason: 'cron' })

    expect(result.errors).toBe(1)
    expect(result.created).toBe(0)
  })

  it('inserts audit log on completion', async () => {
    mockPayload.find.mockResolvedValueOnce({ docs: [] })
    mockProvider.fetchActiveCampagnes.mockResolvedValue([])

    await syncCampagnes({ payload: mockPayload as never, reason: 'cron' })

    expect(mockPayload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'audit-logs',
        data: expect.objectContaining({
          action: 'donations.campagnes.synced',
        }),
        overrideAccess: true,
      }),
    )
  })

  it('noop provider → early return with empty stats', async () => {
    mockProvider.name = 'noop'
    mockProvider.fetchActiveCampagnes.mockResolvedValue([])

    const result = await syncCampagnes({ payload: mockPayload as never, reason: 'cron' })

    expect(result.sourceMode).toBe('noop')
    expect(result.fetched).toBe(0)
    expect(mockPayload.create).not.toHaveBeenCalled()
  })
})
