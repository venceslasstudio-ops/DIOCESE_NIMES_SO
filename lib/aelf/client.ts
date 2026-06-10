import { logger } from '../logger'

import type { AelfOfficeResponse, AelfResponse, OfficeName } from './types'
import { AelfInformationsSchema, AelfResponseSchema } from './types'

import { getPayload } from '@/lib/payload/getPayloadHMR'
import { safeFetch } from '@/lib/security/safe-fetch'

/**
 * Client AELF (api.aelf.org) avec double cache :
 *  - cache DB Payload (collection aelf-cache) — clé `date` pour la messe
 *    (compat historique), `office:date` pour les offices,
 *  - revalidation 24h (les textes d'un jour donné ne changent pas).
 *
 * En cas d'échec API : cache périmé si disponible, sinon `null` — l'UI
 * affiche un état dégradé premium (plus d'iframe aelf.org, cf. 2026-06-10).
 */
export class AelfClient {
  private readonly baseUrl = 'https://api.aelf.org/v1'
  private readonly zone = 'france'
  private readonly timeoutMs = 4000

  private async fetchJson(path: string): Promise<unknown> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => {
      controller.abort()
    }, this.timeoutMs)

    try {
      const response = await safeFetch(`${this.baseUrl}${path}`, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'ParoisseNimesSO/1.0',
        },
      })
      if (!response.ok) {
        logger.error(
          { status: response.status },
          `AELF API error: HTTP ${String(response.status)} for ${path}`,
        )
        return null
      }
      return await response.json()
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        logger.error(`aelf_api_timeout: AELF API timeout for ${path}`)
      } else {
        logger.error(`AELF fetch error for ${path}`)
      }
      return null
    } finally {
      clearTimeout(timeoutId)
    }
  }

  /** Messe(s) du jour, direct API (sans cache DB). */
  async getLecturesDuJourApi(date: string): Promise<AelfResponse | null> {
    const data = await this.fetchJson(`/messes/${date}/${this.zone}`)
    if (data === null) return null
    const parsed = AelfResponseSchema.safeParse(data)
    if (!parsed.success) {
      logger.error(
        { issues: parsed.error.issues.slice(0, 5) },
        `AELF JSON validation error for date ${date}`,
      )
      return null
    }
    return parsed.data
  }

  /** Office (laudes/vêpres/complies) du jour, direct API (sans cache DB). */
  async getOfficeApi(office: OfficeName, date: string): Promise<AelfOfficeResponse | null> {
    const data = await this.fetchJson(`/${office}/${date}/${this.zone}`)
    if (data === null || typeof data !== 'object') return null

    const record = data as Record<string, unknown>
    const infos = AelfInformationsSchema.safeParse(record.informations)
    const rawOffice = record[office]
    if (!infos.success || rawOffice === null || typeof rawOffice !== 'object') {
      logger.error(
        infos.success ? {} : { issues: infos.error.issues.slice(0, 5) },
        `AELF office validation error for ${office} ${date}`,
      )
      return null
    }
    return { informations: infos.data, raw: rawOffice as Record<string, unknown> }
  }

  /** Messe(s) du jour avec cache DB + fallback périmé. */
  async getLecturesDuJour(date: string): Promise<AelfResponse | null> {
    return this.withDbCache(
      date,
      () => this.getLecturesDuJourApi(date),
      (donnees: unknown) => AelfResponseSchema.safeParse(donnees),
    )
  }

  /** Office du jour avec cache DB + fallback périmé (clé `office:date`). */
  async getOffice(office: OfficeName, date: string): Promise<AelfOfficeResponse | null> {
    return this.withDbCache(
      `${office}:${date}`,
      () => this.getOfficeApi(office, date),
      (donnees: unknown) => {
        const record = donnees as { informations?: unknown; raw?: unknown } | null
        if (!record || typeof record !== 'object') return { success: false as const }
        const infos = AelfInformationsSchema.safeParse(record.informations)
        if (!infos.success || record.raw === null || typeof record.raw !== 'object') {
          return { success: false as const }
        }
        return {
          success: true as const,
          data: { informations: infos.data, raw: record.raw as Record<string, unknown> },
        }
      },
    )
  }

  /**
   * Orchestration générique cache DB → API → cache périmé → null.
   * `cacheKey` vit dans le champ texte unique `date` de aelf-cache
   * ("YYYY-MM-DD" pour la messe, "office:YYYY-MM-DD" pour les offices).
   */
  private async withDbCache<T>(
    cacheKey: string,
    fetchApi: () => Promise<T | null>,
    parseCache: (donnees: unknown) => { success: boolean; data?: T },
  ): Promise<T | null> {
    let payload
    try {
      payload = await getPayload()
    } catch {
      logger.error('Failed to initialize Payload in AelfClient')
      return fetchApi()
    }

    try {
      const cacheResult = await payload.find({
        collection: 'aelf-cache',
        where: { date: { equals: cacheKey } },
        limit: 1,
      })
      const cacheEntry = cacheResult.docs[0]

      if (cacheEntry) {
        const isStale =
          new Date().getTime() - new Date(cacheEntry.updatedAt).getTime() > 24 * 60 * 60 * 1000
        if (!isStale) {
          const parsed = parseCache(cacheEntry.donnees)
          if (parsed.success && parsed.data !== undefined) {
            logger.info(`aelf_cache_hit: Valid cache found for ${cacheKey}`)
            return parsed.data
          }
        }
      }

      logger.info(`aelf_cache_miss: Fetching from API for ${cacheKey}`)
      const apiData = await fetchApi()

      if (apiData) {
        try {
          if (cacheEntry) {
            await payload.update({
              collection: 'aelf-cache',
              id: cacheEntry.id,
              data: { donnees: apiData },
            })
          } else {
            await payload.create({
              collection: 'aelf-cache',
              data: { date: cacheKey, donnees: apiData },
            })
          }
        } catch {
          logger.error(`Failed to update AELF cache for ${cacheKey}`)
        }
        return apiData
      }

      if (cacheEntry) {
        const parsed = parseCache(cacheEntry.donnees)
        if (parsed.success && parsed.data !== undefined) {
          logger.info(`aelf_stale_fallback: Using stale cache for ${cacheKey}`)
          return parsed.data
        }
      }

      return null
    } catch {
      logger.error(`Unexpected error in AELF cache flow for ${cacheKey}`)
      return null
    }
  }
}
