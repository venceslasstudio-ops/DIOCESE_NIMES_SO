import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

vi.mock('@/lib/search/providers/get-provider', () => ({
  getSearchProvider: vi.fn(),
  resetSearchProviderCache: vi.fn(),
}))

vi.mock('payload', () => ({
  getPayload: vi.fn().mockImplementation(() =>
    Promise.resolve({
      findByID: vi.fn().mockImplementation(({ collection, id }) => {
        if (collection === 'annonces') {
          return Promise.resolve({
            id,
            titre: `Annonce ${id}`,
            slug: `annonce-${id}`,
            contenu: { root: { type: 'root', children: [] } },
            paroisse: { id: 1, slug: 'bethleem' },
            categorie: 'annonce',
            statut: 'published',
            publishedAt: '2026-01-01T00:00:00.000Z',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          })
        }
        return Promise.resolve(null)
      }),
    }),
  ),
}))

vi.mock('@payload-config', () => ({ default: {} }))

import { getSearchProvider } from '@/lib/search/providers/get-provider'
import { enqueueIndex, clearAllIndexTimers } from '../../../../lib/search/index-queue'

describe('index-queue', () => {
  const mockProvider = {
    indexDocuments: vi.fn().mockResolvedValue({ count: 0, taskId: 't1' }),
    deleteDocuments: vi.fn().mockResolvedValue({ count: 0 }),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    clearAllIndexTimers()
    vi.mocked(getSearchProvider).mockReturnValue(mockProvider as never)
  })

  afterEach(() => {
    clearAllIndexTimers()
  })

  it('accumule les opérations sans envoyer immédiatement', () => {
    enqueueIndex({ collection: 'annonces', docId: '1', action: 'upsert' })
    expect(mockProvider.indexDocuments).not.toHaveBeenCalled()
  })

  it('batch les upserts après le délai', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    enqueueIndex({ collection: 'annonces', docId: '1', action: 'upsert' })
    enqueueIndex({ collection: 'annonces', docId: '2', action: 'upsert' })

    // Avancer le temps au-delà du debounce
    vi.advanceTimersByTime(16000)
    await vi.runAllTimersAsync()

    vi.useRealTimers()

    // Attendre le flush async réel (resolveDocForIndex → findByID).
    // Poll jusqu'à 1 s pour rester robuste sous load CI parallèle.
    const deadline = Date.now() + 1000
    while (mockProvider.indexDocuments.mock.calls.length === 0 && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 20))
    }

    expect(mockProvider.indexDocuments).toHaveBeenCalledTimes(1)
    expect(mockProvider.indexDocuments).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ id: '1', indexName: 'annonces' }),
        expect.objectContaining({ id: '2', indexName: 'annonces' }),
      ]),
    )
  })

  it('envoie delete immédiatement via flush', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    enqueueIndex({ collection: 'annonces', docId: '1', action: 'delete' })

    vi.advanceTimersByTime(16000)
    await vi.runAllTimersAsync()

    expect(mockProvider.deleteDocuments).toHaveBeenCalledTimes(1)
    expect(mockProvider.deleteDocuments).toHaveBeenCalledWith('annonces', ['1'])

    vi.useRealTimers()
  })

  it('coalescent les ops sur le même docId (dernier gagne)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    enqueueIndex({ collection: 'annonces', docId: '1', action: 'upsert' })
    enqueueIndex({ collection: 'annonces', docId: '1', action: 'delete' })

    vi.advanceTimersByTime(16000)
    await vi.runAllTimersAsync()

    // Seulement 1 call à deleteDocuments car delete écrase upsert
    expect(mockProvider.deleteDocuments).toHaveBeenCalledTimes(1)
    expect(mockProvider.deleteDocuments).toHaveBeenCalledWith('annonces', ['1'])

    vi.useRealTimers()
  })
})
