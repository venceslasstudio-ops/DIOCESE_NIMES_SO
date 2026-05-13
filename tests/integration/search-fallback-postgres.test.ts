import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({ NODE_ENV: 'test', SEARCH_PROVIDER: 'postgres' })),
}))

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

vi.mock('payload', () => ({
  getPayload: vi.fn().mockImplementation(() =>
    Promise.resolve({
      db: {
        pool: {
          query: vi.fn().mockResolvedValue({ rows: [] }),
        },
      },
    }),
  ),
}))

vi.mock('@payload-config', () => ({ default: {} }))

import { getSearchProvider, resetSearchProviderCache } from '@/lib/search/providers/get-provider'

describe('search fallback postgres', () => {
  beforeEach(() => {
    resetSearchProviderCache()
  })

  it('postgres provider is selected when SEARCH_PROVIDER=postgres', async () => {
    process.env.SEARCH_PROVIDER = 'postgres'
    const provider = getSearchProvider()
    expect(provider.name).toBe('postgres')
  })

  it('postgres search returns empty results without crashing', async () => {
    process.env.SEARCH_PROVIDER = 'postgres'
    resetSearchProviderCache()
    const provider = getSearchProvider()
    const results = await provider.search({ q: 'messe' })
    // Le mock retourne des rows vides par défaut
    expect(results.totalHits).toBe(0)
    expect(results.hits).toEqual([])
    expect(results.query).toBe('messe')
  })

  it('postgres healthCheck pings the database', async () => {
    process.env.SEARCH_PROVIDER = 'postgres'
    resetSearchProviderCache()
    const provider = getSearchProvider()
    const health = await provider.healthCheck()
    expect(health.ok).toBe(true)
  })
})
