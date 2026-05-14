import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { AelfClient } from '../../../lib/aelf/client'
import { logger } from '../../../lib/logger'

vi.mock('../../../lib/logger', () => ({
  logger: {
    error: vi.fn(),
    info: vi.fn(),
  },
}))

const mockPayload = {
  find: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
}

vi.mock('@/lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn(() => Promise.resolve(mockPayload)),
}))

vi.mock('@/lib/security/safe-fetch', () => ({
  safeFetch: (url: string, init?: RequestInit) => global.fetch(url, init),
}))

const validMockData = {
  informations: {
    date: '2026-05-08',
    zone: 'romain',
    couleur: 'blanc',
  },
  messes: [
    {
      nom: 'Messe du jour',
      lectures: [
        {
          type: 'lecture_1',
          titre: 'Titre lecture 1',
          contenu: '<p>Contenu</p>',
        },
      ],
    },
  ],
}

describe('AelfClient', () => {
  let client: AelfClient

  beforeEach(() => {
    client = new AelfClient()
    vi.useFakeTimers()
    mockPayload.find.mockReset()
    mockPayload.create.mockReset()
    mockPayload.update.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  describe('getLecturesDuJourApi', () => {
    it('should fetch and return validated data on success', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(validMockData),
      })

      const result = await client.getLecturesDuJourApi('2026-05-08')

      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.aelf.org/v1/messes/2026-05-08/france',
        expect.objectContaining({
          headers: expect.objectContaining({
            Accept: 'application/json',
          }),
        }),
      )
      expect(result).toEqual(validMockData)
      expect(logger.error).not.toHaveBeenCalled()
    })

    it('should return null and log error on HTTP 500', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      })

      const result = await client.getLecturesDuJourApi('2026-05-08')

      expect(result).toBeNull()
      expect(logger.error).toHaveBeenCalledWith(
        { status: 500 },
        'AELF API error: HTTP 500 for date 2026-05-08',
      )
    })

    it('should return null and log aelf_api_timeout on timeout', async () => {
      global.fetch = vi.fn().mockImplementation(() => {
        return new Promise((_, reject) => {
          setTimeout(() => {
            const error = new Error('AbortError')
            error.name = 'AbortError'
            reject(error)
          }, 3000)
        })
      })

      const fetchPromise = client.getLecturesDuJourApi('2026-05-08')

      // Fast-forward to trigger the abort
      vi.advanceTimersByTime(3000)

      const result = await fetchPromise

      expect(result).toBeNull()
      expect(logger.error).toHaveBeenCalledWith(
        'aelf_api_timeout: AELF API timeout for date 2026-05-08',
      )
    })
  })

  describe('getLecturesDuJour (Cache Logic)', () => {
    it('should return cached data if fresh (hit)', async () => {
      mockPayload.find.mockResolvedValue({
        docs: [
          {
            id: 1,
            date: '2026-05-08',
            donnees: validMockData,
            updatedAt: new Date().toISOString(),
          },
        ],
      })

      const result = await client.getLecturesDuJour('2026-05-08')

      expect(mockPayload.find).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: 'aelf-cache',
          where: { date: { equals: '2026-05-08' } },
        }),
      )
      expect(result).toEqual(validMockData)
      expect(global.fetch).not.toHaveBeenCalled()
      expect(logger.info).toHaveBeenCalledWith(
        'aelf_cache_hit: Valid cache found for date 2026-05-08',
      )
    })

    it('should fetch API, update cache, and return data if cache is empty (miss)', async () => {
      mockPayload.find.mockResolvedValue({ docs: [] })
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(validMockData),
      })

      const result = await client.getLecturesDuJour('2026-05-08')

      expect(global.fetch).toHaveBeenCalled()
      expect(mockPayload.create).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: 'aelf-cache',
          data: {
            date: '2026-05-08',
            donnees: validMockData,
          },
        }),
      )
      expect(result).toEqual(validMockData)
    })

    it('should fetch API, update cache if cache is stale', async () => {
      mockPayload.find.mockResolvedValue({
        docs: [
          {
            id: 123,
            date: '2026-05-08',
            donnees: validMockData,
            updatedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(), // 48h ago
          },
        ],
      })

      const newMockData = {
        ...validMockData,
        informations: { ...validMockData.informations, couleur: 'rouge' },
      }
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(newMockData),
      })

      const result = await client.getLecturesDuJour('2026-05-08')

      expect(global.fetch).toHaveBeenCalled()
      expect(mockPayload.update).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: 'aelf-cache',
          id: 123,
          data: {
            donnees: newMockData,
          },
        }),
      )
      expect(result).toEqual(newMockData)
    })

    it('should fallback to stale cache if API fails', async () => {
      const staleDate = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
      mockPayload.find.mockResolvedValue({
        docs: [
          {
            id: 123,
            date: '2026-05-08',
            donnees: validMockData,
            updatedAt: staleDate,
          },
        ],
      })

      global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 })

      const result = await client.getLecturesDuJour('2026-05-08')

      expect(global.fetch).toHaveBeenCalled()
      expect(mockPayload.update).not.toHaveBeenCalled()
      expect(result).toEqual(validMockData)
      expect(logger.info).toHaveBeenCalledWith(
        'aelf_stale_fallback: Using stale cache for date 2026-05-08',
      )
    })

    it('should return fallback iframe url if cache is empty and API fails', async () => {
      mockPayload.find.mockResolvedValue({ docs: [] })
      global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 })

      const result = await client.getLecturesDuJour('2026-05-08')

      expect(global.fetch).toHaveBeenCalled()
      expect(result).toEqual({ fallbackIframeUrl: 'https://www.aelf.org/2026-05-08/romain/messe' })
    })
  })
})
