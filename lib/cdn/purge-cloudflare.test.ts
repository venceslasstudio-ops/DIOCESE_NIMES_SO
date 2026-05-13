import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFetch = vi.hoisted(() => vi.fn())
vi.stubGlobal('fetch', mockFetch)

const defaultEnv = {
  CLOUDFLARE_ZONE_ID: 'test-zone-id',
  CLOUDFLARE_PURGE_TOKEN: 'test-purge-token',
  NEXT_PUBLIC_SITE_URL: 'https://example.com',
  S3_BUCKET_MEDIAS: 'medias',
  NODE_ENV: 'test',
}

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => defaultEnv),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}))

import { purgeCloudflareCache } from './purge-cloudflare'

import { getEnv } from '@/lib/env'

describe('purgeCloudflareCache', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getEnv).mockReturnValue(defaultEnv as ReturnType<typeof getEnv>)
  })

  it('purge un seul chunk de 2 URLs avec succès', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, result: { id: 'purge-123' } }),
    })

    const result = await purgeCloudflareCache({
      urls: [
        'https://example.com/api/feuille/bethleem?week=2026-W20',
        'https://example.com/api/feuille/bethleem',
      ],
    })

    expect(result.success).toBe(true)
    expect(result.purgedCount).toBe(2)
    expect(mockFetch).toHaveBeenCalledTimes(1)
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://api.cloudflare.com/client/v4/zones/test-zone-id/purge_cache')
    expect(init.method).toBe('POST')
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer test-purge-token',
      'Content-Type': 'application/json',
    })
    const body = JSON.parse(init.body as string)
    expect(body.files).toEqual([
      'https://example.com/api/feuille/bethleem?week=2026-W20',
      'https://example.com/api/feuille/bethleem',
    ])
  })

  it('retourne skipped si credentials manquantes', async () => {
    const { getEnv } = await import('@/lib/env')
    vi.mocked(getEnv).mockReturnValue({
      CLOUDFLARE_ZONE_ID: undefined,
      CLOUDFLARE_PURGE_TOKEN: undefined,
      NEXT_PUBLIC_SITE_URL: 'https://example.com',
      S3_BUCKET_MEDIAS: 'medias',
      NODE_ENV: 'test',
    } as ReturnType<typeof getEnv>)

    const result = await purgeCloudflareCache({
      urls: ['https://example.com/api/feuille/bethleem'],
    })
    expect(result.success).toBe(false)
    expect(result.error).toContain('Missing Cloudflare credentials')
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('gère une erreur HTTP Cloudflare', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 403,
      text: async () => 'Forbidden',
    })

    const result = await purgeCloudflareCache({
      urls: ['https://example.com/api/feuille/bethleem'],
    })
    expect(result.success).toBe(false)
    expect(result.error).toContain('HTTP 403')
  })

  it('gère une exception réseau', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'))

    const result = await purgeCloudflareCache({
      urls: ['https://example.com/api/feuille/bethleem'],
    })
    expect(result.success).toBe(false)
    expect(result.error).toContain('Network error')
  })

  it('gère un retour API success=false', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: false, errors: [{ message: 'Bad request' }] }),
    })

    const result = await purgeCloudflareCache({
      urls: ['https://example.com/api/feuille/bethleem'],
    })
    expect(result.success).toBe(false)
    expect(result.error).toContain('success=false')
  })

  it('découpe en chunks de 30 URLs', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    })

    const urls = Array.from(
      { length: 35 },
      (_, i) =>
        `https://example.com/api/feuille/bethleem?week=2026-W${String(i + 1).padStart(2, '0')}`,
    )
    const result = await purgeCloudflareCache({ urls })

    expect(result.success).toBe(true)
    expect(result.purgedCount).toBe(35)
    expect(mockFetch).toHaveBeenCalledTimes(2)
  })
})
