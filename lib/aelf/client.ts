import type { AelfResponse } from './types'
import { AelfResponseSchema } from './types'
import { logger } from '../logger'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { safeFetch } from '@/lib/security/safe-fetch'

export class AelfClient {
  private readonly baseUrl = 'https://api.aelf.org/v1'

  /**
   * Fetches the daily readings from AELF API directly for a specific date
   * @param date Date in YYYY-MM-DD format
   */
  async getLecturesDuJourApi(date: string): Promise<AelfResponse | null> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => {
      controller.abort()
    }, 3000) // 3s timeout

    try {
      const url = `${this.baseUrl}/messes/${date}/france`
      const response = await safeFetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'ParoisseNimesSO/1.0',
        },
      })

      if (!response.ok) {
        logger.error(
          { status: response.status },
          `AELF API error: HTTP ${String(response.status)} for date ${date}`,
        )
        return null
      }

      const data = await response.json()

      const parsedData = AelfResponseSchema.safeParse(data)
      if (!parsedData.success) {
        logger.error(
          { issues: parsedData.error.issues.slice(0, 5) },
          `AELF JSON validation error for date ${date}`,
        )
        return null
      }

      return parsedData.data
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        logger.error(`aelf_api_timeout: AELF API timeout for date ${date}`)
      } else {
        logger.error(`AELF fetch error for date ${date}`)
      }
      return null
    } finally {
      clearTimeout(timeoutId)
    }
  }

  /**
   * Orchestrates the cache logic and fallback.
   * If cache hit and valid (< 24h), returns cached data.
   * If miss or stale, fetches from API, updates cache, and returns data.
   * If API fails and cache exists (even stale), returns stale cache.
   * If API fails and cache empty, returns a structured fallback iframe.
   *
   * @param date Date in YYYY-MM-DD format
   */
  async getLecturesDuJour(date: string): Promise<AelfResponse | { fallbackIframeUrl: string }> {
    let payload
    try {
      payload = await getPayload()
    } catch (_error) {
      logger.error('Failed to initialize Payload in AelfClient')
      // If DB is totally unreachable, try API directly.
      const apiData = await this.getLecturesDuJourApi(date)
      if (apiData) return apiData
      return this.getFallbackResponse(date)
    }

    try {
      // 1. Check cache
      const cacheResult = await payload.find({
        collection: 'aelf-cache',
        where: {
          date: { equals: date },
        },
        limit: 1,
      })

      const cacheEntry = cacheResult.docs[0]

      if (cacheEntry) {
        const isStale =
          new Date().getTime() - new Date(cacheEntry.updatedAt).getTime() > 24 * 60 * 60 * 1000

        if (!isStale) {
          logger.info(`aelf_cache_hit: Valid cache found for date ${date}`)
          // Re-validate to ensure type safety
          const parsed = AelfResponseSchema.safeParse(cacheEntry.donnees)
          if (parsed.success) return parsed.data
        }
      }

      // 2. Fetch from API (miss or stale)
      logger.info(`aelf_cache_miss: Fetching from API for date ${date}`)
      const apiData = await this.getLecturesDuJourApi(date)

      if (apiData) {
        // 3. Save to cache
        try {
          if (cacheEntry) {
            await payload.update({
              collection: 'aelf-cache',
              id: cacheEntry.id,
              data: {
                donnees: apiData,
              },
            })
          } else {
            await payload.create({
              collection: 'aelf-cache',
              data: {
                date,
                donnees: apiData,
              },
            })
          }
        } catch (_dbError) {
          logger.error(`Failed to update AELF cache for date ${date}`)
        }

        return apiData
      }

      // 4. API failed. If stale cache exists, use it.
      if (cacheEntry) {
        logger.info(`aelf_stale_fallback: Using stale cache for date ${date}`)
        const parsed = AelfResponseSchema.safeParse(cacheEntry.donnees)
        if (parsed.success) return parsed.data
      }

      // 5. Total failure, return fallback
      return this.getFallbackResponse(date)
    } catch (_err) {
      logger.error(`Unexpected error in getLecturesDuJour for date ${date}`)
      return this.getFallbackResponse(date)
    }
  }

  private getFallbackResponse(date: string): { fallbackIframeUrl: string } {
    return {
      fallbackIframeUrl: `https://www.aelf.org/${date}/romain/messe`,
    }
  }
}
