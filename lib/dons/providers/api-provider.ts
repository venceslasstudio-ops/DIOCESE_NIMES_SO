import { z } from 'zod'

import { getEnv } from '../../env'
import { logger } from '../../logger'
import type { CampagneSource, CampagnesProvider } from './provider'

const apiCampagneSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((v) => String(v)),
  titre: z.string().min(1),
  slug: z.string().min(1),
  resume: z.string().min(1).max(500),
  imageUrl: z
    .url()
    .optional()
    .or(z.literal('').transform(() => undefined)),
  urlOfficielle: z.url().startsWith('https://'),
  montantCible: z
    .number()
    .positive()
    .optional()
    .or(z.literal('').transform(() => undefined)),
  montantCollecte: z
    .number()
    .positive()
    .optional()
    .or(z.literal('').transform(() => undefined)),
  dateDebut: z.iso
    .datetime()
    .or(z.iso.date())
    .optional()
    .or(z.literal('').transform(() => undefined)),
  dateFin: z.iso
    .datetime()
    .or(z.iso.date())
    .optional()
    .or(z.literal('').transform(() => undefined)),
  categorie: z.enum(['denier', 'urgence', 'mission', 'projet', 'autre']).catch('autre'),
  priorite: z.number().int().default(0),
})

const BOT_USER_AGENT =
  'Mozilla/5.0 (compatible; ParoissesNimesSudBot/1.0; +https://nimes-sud.catholique.fr/about-bot)'

export class ApiProvider implements CampagnesProvider {
  readonly name = 'api' as const

  private readonly apiUrl: string

  constructor(apiUrl: string) {
    this.apiUrl = apiUrl
  }

  async healthCheck(): Promise<{ ok: boolean; latencyMs: number }> {
    const start = Date.now()
    try {
      const ctrl = new AbortController()
      const timeout = setTimeout(() => {
        ctrl.abort()
      }, 5000)
      const res = await fetch(this.apiUrl, {
        method: 'HEAD',
        headers: { 'User-Agent': BOT_USER_AGENT },
        signal: ctrl.signal,
      })
      clearTimeout(timeout)
      return { ok: res.ok, latencyMs: Date.now() - start }
    } catch {
      return { ok: false, latencyMs: Date.now() - start }
    }
  }

  async fetchActiveCampagnes(): Promise<CampagneSource[]> {
    const start = Date.now()
    logger.info({ url: this.apiUrl }, 'campagnes.api.fetch.start')

    let lastError: Error | undefined

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const ctrl = new AbortController()
        const timeout = setTimeout(() => {
          ctrl.abort()
        }, 15000)

        const res = await fetch(this.apiUrl, {
          headers: {
            Accept: 'application/json',
            'User-Agent': BOT_USER_AGENT,
          },
          signal: ctrl.signal,
        })
        clearTimeout(timeout)

        if (!res.ok) {
          throw new Error(`HTTP ${res.status} ${res.statusText}`)
        }

        const raw: unknown = await res.json()

        // Supporte à la fois { campagnes: [...] } et [...]
        let data: unknown[]
        if (Array.isArray(raw)) {
          data = raw
        } else if (raw && typeof raw === 'object') {
          const obj = raw as { campagnes?: unknown; data?: unknown }
          const candidate = obj.campagnes ?? obj.data ?? []
          data = Array.isArray(candidate) ? candidate : []
        } else {
          data = []
        }

        if (!Array.isArray(data)) {
          throw new Error('Réponse API invalide : attendu un tableau')
        }

        const sources: CampagneSource[] = []
        let invalidCount = 0

        for (const item of data) {
          const parsed = apiCampagneSchema.safeParse(item)
          if (!parsed.success) {
            invalidCount++
            const itemId =
              item && typeof item === 'object' && 'id' in item
                ? (item as { id?: unknown }).id
                : undefined
            logger.warn(
              { errors: parsed.error.issues, externalId: itemId },
              'campagnes.api.validation.failed',
            )
            continue
          }

          const c = parsed.data
          sources.push({
            externalId: c.id,
            titre: c.titre,
            slug: c.slug,
            resume: c.resume.slice(0, 280),
            imageUrl: c.imageUrl,
            urlOfficielle: c.urlOfficielle,
            montantCible: c.montantCible,
            montantCollecte: c.montantCollecte,
            dateDebut: c.dateDebut ? new Date(c.dateDebut) : undefined,
            dateFin: c.dateFin ? new Date(c.dateFin) : undefined,
            categorie: c.categorie,
            priorite: c.priorite,
          })
        }

        logger.info(
          { count: sources.length, invalid: invalidCount, durationMs: Date.now() - start },
          'campagnes.api.fetch.success',
        )
        return sources
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err))
        logger.warn({ attempt, error: lastError.message }, 'campagnes.api.fetch.retry')
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 2000))
        }
      }
    }

    logger.error(
      { error: lastError?.message, durationMs: Date.now() - start },
      'campagnes.api.fetch.error',
    )
    throw lastError ?? new Error('Échec récupération campagnes via API')
  }
}

export function createApiProvider(): CampagnesProvider | null {
  const env = getEnv()
  const url = env.DIOCESE_CAMPAGNES_API_URL
  if (!url) return null
  return new ApiProvider(url)
}
