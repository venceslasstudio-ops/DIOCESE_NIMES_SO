import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

vi.mock('@/lib/search/providers/get-provider', () => ({
  getSearchProvider: vi.fn(),
}))

vi.mock('payload', () => ({
  getPayload: vi.fn().mockImplementation(() =>
    Promise.resolve({
      find: vi.fn().mockImplementation(({ collection }) => {
        const counts: Record<string, number> = {
          annonces: 100,
          homelies: 50,
          evenements: 30,
          groupes: 20,
        }
        return Promise.resolve({ totalDocs: counts[collection] ?? 0 })
      }),
      create: vi.fn().mockResolvedValue({}),
    }),
  ),
}))

vi.mock('@payload-config', () => ({ default: {} }))

import { getSearchProvider } from '@/lib/search/providers/get-provider'
import { GET } from '../../app/api/cron/search-coherence/route'

describe('search coherence cron', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('retourne 401 sans auth', async () => {
    const req = new Request('http://localhost/api/cron/search-coherence')
    const res = await GET(req)
    expect(res.status).toBe(401)
  })

  it('détecte le drift quand les counts diffèrent', async () => {
    vi.mocked(getSearchProvider).mockReturnValue({
      search: vi.fn().mockImplementation(({ indexes }) => {
        if (indexes?.includes('annonces')) {
          return Promise.resolve({ totalHits: 90 })
        }
        return Promise.resolve({ totalHits: 0 })
      }),
      name: 'meilisearch',
    } as never)

    const req = new Request('http://localhost/api/cron/search-coherence', {
      headers: { authorization: 'Bearer test-cron-token' },
    })

    process.env.CRON_INTERNAL_TOKEN = 'test-cron-token'
    const res = await GET(req)
    const json = (await res.json()) as unknown as {
      ok: boolean
      drift: boolean
      results: { index: string; dbCount: number; searchCount: number; drift: boolean }[]
    }

    expect(json.ok).toBe(true)
    expect(json.drift).toBe(true)

    const annoncesResult = json.results.find((r) => r.index === 'annonces')!
    expect(annoncesResult.dbCount).toBe(100)
    expect(annoncesResult.searchCount).toBe(90)
    expect(annoncesResult.drift).toBe(true)
  })

  it('pas de drift si counts alignés', async () => {
    vi.mocked(getSearchProvider).mockReturnValue({
      search: vi.fn().mockImplementation(({ indexes }) => {
        const counts: Record<string, number> = {
          annonces: 100,
          homelies: 50,
          evenements: 30,
          groupes: 20,
        }
        const idx = indexes?.[0] ?? 'annonces'
        return Promise.resolve({ totalHits: counts[idx] ?? 0 })
      }),
      name: 'meilisearch',
    } as never)

    const req = new Request('http://localhost/api/cron/search-coherence', {
      headers: { authorization: 'Bearer test-cron-token' },
    })

    process.env.CRON_INTERNAL_TOKEN = 'test-cron-token'
    const res = await GET(req)
    const json = (await res.json()) as unknown as Record<string, unknown>

    expect(json.ok).toBe(true)
    expect(json.drift).toBe(false)
  })
})
