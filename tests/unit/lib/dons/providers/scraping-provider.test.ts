import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

import { ScrapingProvider } from '../../../../../lib/dons/providers/scraping-provider'

process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000'

vi.mock('../../../../../lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

function loadFixture(name: string): string {
  const p = path.resolve(__dirname, '../../../../fixtures/diocese', name)
  return fs.readFileSync(p, 'utf-8')
}

describe('lib/dons/providers/scraping-provider', () => {
  let fetchSpy: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchSpy = vi.fn()
    globalThis.fetch = fetchSpy as unknown as typeof fetch
  })

  afterEach(() => {
    fetchSpy.mockReset()
  })

  it('parses v1 HTML format correctly', async () => {
    const html = loadFixture('scraping-html-v1.html')
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => html,
    })

    const provider = new ScrapingProvider('https://donnons-gard-catholique.fr/campagnes')
    const result = await provider.fetchActiveCampagnes()

    expect(result.length).toBeGreaterThanOrEqual(1)
    expect(result[0]).toMatchObject({
      titre: expect.stringContaining('Saint-Pierre'),
      urlOfficielle: expect.stringContaining('donnons-gard-catholique.fr'),
    })
  })

  it('parses v2-changed HTML format with fallback selectors', async () => {
    const html = loadFixture('scraping-html-v2-changed.html')
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => html,
    })

    const provider = new ScrapingProvider('https://donnons-gard-catholique.fr/campagnes')
    const result = await provider.fetchActiveCampagnes()

    expect(result.length).toBeGreaterThanOrEqual(1)
  })

  it('returns empty array for broken HTML', async () => {
    const html = loadFixture('scraping-html-broken.html')
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => html,
    })

    const provider = new ScrapingProvider('https://donnons-gard-catholique.fr/campagnes')
    const result = await provider.fetchActiveCampagnes()

    expect(result).toEqual([])
  })

  it('throws on HTTP 429', async () => {
    fetchSpy.mockResolvedValueOnce({
      ok: false,
      status: 429,
      statusText: 'Too Many Requests',
      text: async () => 'Rate limited',
    })

    const provider = new ScrapingProvider('https://donnons-gard-catholique.fr/campagnes')
    await expect(provider.fetchActiveCampagnes()).rejects.toThrow('HTTP 429')
  })

  it('healthCheck returns ok for 200', async () => {
    fetchSpy.mockResolvedValueOnce({ ok: true, status: 200 })
    const provider = new ScrapingProvider('https://donnons-gard-catholique.fr/campagnes')
    const result = await provider.healthCheck()
    expect(result.ok).toBe(true)
    expect(result.latencyMs).toBeGreaterThanOrEqual(0)
  })

  it('uses identifiable User-Agent', async () => {
    const html = loadFixture('scraping-html-v1.html')
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => html,
    })

    const provider = new ScrapingProvider('https://donnons-gard-catholique.fr/campagnes')
    await provider.fetchActiveCampagnes()

    const call = fetchSpy.mock.calls[0] as [string, { headers: Record<string, string> }]
    expect(call[1]?.headers?.['User-Agent']).toContain('ParoissesNimesSudBot')
  })
})
