import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({ NODE_ENV: 'test', SEARCH_PROVIDER: 'noop' })),
}))

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

import { NoopProvider } from '@/lib/search/providers/noop'

describe('NoopProvider', () => {
  const provider = new NoopProvider()

  it('name is noop', () => {
    expect(provider.name).toBe('noop')
  })

  it('search returns empty results', async () => {
    const results = await provider.search({ q: 'foo' })
    expect(results.hits).toEqual([])
    expect(results.totalHits).toBe(0)
    expect(results.query).toBe('foo')
  })

  it('indexDocuments returns zero count', async () => {
    const result = await provider.indexDocuments([])
    expect(result.count).toBe(0)
  })

  it('deleteDocuments returns count', async () => {
    const result = await provider.deleteDocuments('annonces', ['1', '2'])
    expect(result.count).toBe(2)
  })

  it('healthCheck returns ok', async () => {
    const health = await provider.healthCheck()
    expect(health.ok).toBe(true)
    expect(health.latencyMs).toBe(0)
  })
})
