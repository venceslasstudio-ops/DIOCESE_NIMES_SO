import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    NODE_ENV: 'test',
    MEILI_HOST: 'http://localhost:7700',
    MEILI_ADMIN_KEY: 'test',
  })),
}))

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

import type { SearchDocument } from '@/lib/search/provider'
import { MeilisearchProvider } from '@/lib/search/providers/meilisearch'

// Mock meilisearch SDK
vi.mock('meilisearch', () => ({
  MeiliSearch: vi.fn().mockImplementation(() => ({
    health: vi.fn().mockResolvedValue({ status: 'available' }),
    getVersion: vi.fn().mockResolvedValue({ pkgVersion: '1.10.0' }),
    createIndex: vi.fn().mockResolvedValue({}),
    index: vi.fn().mockImplementation((indexName: string) => ({
      updateSettings: vi.fn().mockResolvedValue({}),
      addDocuments: vi.fn().mockResolvedValue({ taskUid: 42, uid: 42 }),
      deleteDocuments: vi.fn().mockResolvedValue({}),
      deleteAllDocuments: vi.fn().mockResolvedValue({}),
    })),
    multiSearch: vi.fn().mockResolvedValue({
      results: [
        {
          indexUid: 'annonces',
          estimatedTotalHits: 2,
          hits: [
            {
              id: '1',
              title: 'Messe dominicale',
              body: 'La messe de dimanche...',
              url: '/annonces/1',
              publishedAt: 1700000000000,
              _formatted: { title: 'Messe dominicale', body: 'La messe de dimanche...' },
            },
          ],
        },
      ],
    }),
    createKey: vi.fn().mockResolvedValue({ uid: 'key-1', key: 'search-key-abc' }),
    getKeys: vi.fn().mockResolvedValue({ results: [] }),
  })),
}))

describe('MeilisearchProvider', () => {
  let provider: MeilisearchProvider

  beforeEach(() => {
    vi.clearAllMocks()
    provider = new MeilisearchProvider('https://search.fly.dev', 'admin-key')
  })

  it('name is meilisearch', () => {
    expect(provider.name).toBe('meilisearch')
  })

  it('healthCheck returns ok when available', async () => {
    const health = await provider.healthCheck()
    expect(health.ok).toBe(true)
    expect(health.version).toBe('1.10.0')
    expect(health.latencyMs).toBeGreaterThanOrEqual(0)
  })

  it('search returns mapped hits', async () => {
    const results = await provider.search({ q: 'messe' })
    expect(results.totalHits).toBe(2)
    expect(results.hits.length).toBe(1)
    const firstHit = results.hits[0]!
    expect(firstHit.title).toBe('Messe dominicale')
    expect(firstHit.indexName).toBe('annonces')
  })

  it('indexDocuments groups by index', async () => {
    const docs: SearchDocument[] = [
      { id: '1', indexName: 'annonces', title: 'A', body: 'B', url: '/a', publishedAt: 1 },
      { id: '2', indexName: 'annonces', title: 'C', body: 'D', url: '/c', publishedAt: 2 },
    ]
    const result = await provider.indexDocuments(docs)
    expect(result.count).toBe(2)
    expect(result.taskId).toBeDefined()
  })
})
