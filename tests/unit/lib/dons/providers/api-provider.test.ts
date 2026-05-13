import { describe, it, expect, vi, beforeEach } from 'vitest'

process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000'

const fetchSpy = vi.hoisted(() => vi.fn())
globalThis.fetch = fetchSpy as unknown as typeof fetch

vi.mock('../../../../../lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

import { ApiProvider } from '../../../../../lib/dons/providers/api-provider'

describe('lib/dons/providers/api-provider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fetchSpy.mockReset()
  })

  it('fetches and parses valid campagnes', async () => {
    const fixture = await import('../../../../fixtures/diocese/api-success.json')
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => fixture.default,
    })

    const provider = new ApiProvider('https://donnons-gard-catholique.fr/api/campagnes.json')
    const result = await provider.fetchActiveCampagnes()

    expect(result).toHaveLength(3)
    expect(result[0]).toMatchObject({
      externalId: 'camp-1',
      titre: 'Collecte pour les séminaristes',
      slug: 'collecte-seminaristes',
      categorie: 'mission',
      priorite: 2,
    })
    expect(result[0]?.montantCible).toBe(15000)
    expect(result[0]?.dateDebut).toBeInstanceOf(Date)
  })

  it('handles HTTP 4xx → throws', async () => {
    fetchSpy.mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      json: async () => ({}),
    })

    const provider = new ApiProvider('https://donnons-gard-catholique.fr/api/campagnes.json')
    await expect(provider.fetchActiveCampagnes()).rejects.toThrow('HTTP 404')
  })

  it('handles HTTP 5xx → retry 1x then throws', async () => {
    fetchSpy
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        json: async () => ({}),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        json: async () => ({}),
      })

    const provider = new ApiProvider('https://donnons-gard-catholique.fr/api/campagnes.json')
    await expect(provider.fetchActiveCampagnes()).rejects.toThrow('HTTP 503')
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('handles timeout → throws', async () => {
    fetchSpy.mockImplementation(
      () =>
        new Promise((_, reject) => {
          setTimeout(() => {
            reject(new Error('AbortError'))
          }, 10)
        }),
    )

    const provider = new ApiProvider('https://donnons-gard-catholique.fr/api/campagnes.json')
    await expect(provider.fetchActiveCampagnes()).rejects.toThrow()
  })

  it('validates strict Zod schema — rejects invalid entries', async () => {
    const invalidData = [
      {
        id: 'valid',
        titre: 'OK',
        slug: 'ok',
        resume: 'ok',
        urlOfficielle: 'https://donnons-gard-catholique.fr/ok',
        categorie: 'mission',
        priorite: 0,
      },
      {
        id: 'invalid',
        titre: '',
        slug: '',
        resume: '',
        urlOfficielle: 'not-a-url',
        categorie: 'bad',
        priorite: 0,
      },
    ]
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      json: async () => invalidData,
    })

    const provider = new ApiProvider('https://donnons-gard-catholique.fr/api/campagnes.json')
    const result = await provider.fetchActiveCampagnes()
    expect(result).toHaveLength(1)
    expect(result[0]?.externalId).toBe('valid')
  })

  it('healthCheck returns ok for 200', async () => {
    fetchSpy.mockResolvedValueOnce({ ok: true, status: 200 })
    const provider = new ApiProvider('https://donnons-gard-catholique.fr/api/campagnes.json')
    const result = await provider.healthCheck()
    expect(result.ok).toBe(true)
    expect(result.latencyMs).toBeGreaterThanOrEqual(0)
  })

  it('healthCheck returns ok=false for 500', async () => {
    fetchSpy.mockResolvedValueOnce({ ok: false, status: 500 })
    const provider = new ApiProvider('https://donnons-gard-catholique.fr/api/campagnes.json')
    const result = await provider.healthCheck()
    expect(result.ok).toBe(false)
  })
})
