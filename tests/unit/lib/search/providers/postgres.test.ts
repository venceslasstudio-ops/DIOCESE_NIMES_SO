import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://test:test@localhost/test',
    PAYLOAD_SECRET: 'test-secret-32-chars-long-minimum',
  })),
}))

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

import { PostgresProvider } from '@/lib/search/providers/postgres'

vi.mock('payload', () => ({
  getPayload: vi.fn().mockImplementation(() =>
    Promise.resolve({
      db: {
        pool: {
          query: vi.fn().mockResolvedValue({
            rows: [
              {
                id: 'doc-1',
                title: 'Messe de Noël',
                snippet: 'Messe de Noël...',
                rank: 0.95,
                paroisse_id: 1,
                categorie: 'culte',
                published_at: '2024-12-25T00:00:00Z',
                slug: 'messe-noel',
              },
            ],
          }),
        },
      },
    }),
  ),
}))

vi.mock('@payload-config', () => ({ default: {} }))

describe('PostgresProvider', () => {
  const provider = new PostgresProvider()

  it('name is postgres', () => {
    expect(provider.name).toBe('postgres')
  })

  it('healthCheck returns ok when db responds', async () => {
    const health = await provider.healthCheck()
    expect(health.ok).toBe(true)
    expect(health.latencyMs).toBeGreaterThanOrEqual(0)
  })

  it('search maps db rows to hits with correct url construction', async () => {
    const results = await provider.search({ q: 'messe' })
    // 4 indexes (annonces, homelies, evenements, groupes) × 1 mocked row each
    expect(results.hits.length).toBe(4)
    const firstHit = results.hits[0]!
    expect(firstHit.title).toBe('Messe de Noël')
    expect(firstHit.paroisseSlug).toBe('1')
    expect(firstHit.score).toBe(0.95)
    expect(firstHit.url).toBe('/annonces/messe-noel')
  })

  it('deleteDocuments returns zero (tsvector auto-maintained)', async () => {
    const result = await provider.deleteDocuments('annonces', ['1'])
    expect(result.count).toBe(0)
  })
})
