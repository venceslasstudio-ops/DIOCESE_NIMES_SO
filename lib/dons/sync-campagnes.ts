import type { Payload } from 'payload'
import sanitizeHtml from 'sanitize-html'

import { getProvider } from './providers/get-provider'
import type { CampagneSource } from './providers/provider'
import { logger } from '../logger'
import { URL_WHITELIST } from './schema'
import { evaluateCircuitBreaker } from './circuit-breaker'

export interface SyncResult {
  fetched: number
  created: number
  updated: number
  deactivated: number
  errors: number
  durationMs: number
  sourceMode: 'api' | 'scraping' | 'noop'
  circuitBreakerOpen?: boolean
}

function isUrlWhitelisted(url: string): boolean {
  try {
    const parsed = new URL(url)
    const hostname = parsed.hostname.toLowerCase()
    return URL_WHITELIST.some((d) => hostname === d || hostname.endsWith(`.${d}`))
  } catch {
    return false
  }
}

function sanitizeText(text: string): string {
  return sanitizeHtml(text, { allowedTags: [], allowedAttributes: {} }).trim()
}

function campagneHasChanged(existing: Record<string, unknown>, source: CampagneSource): boolean {
  const fields: [string, unknown][] = [
    ['titre', source.titre],
    ['resume', source.resume],
    ['imageUrl', source.imageUrl ?? null],
    ['urlOfficielle', source.urlOfficielle],
    ['montantCible', source.montantCible ?? null],
    ['montantCollecte', source.montantCollecte ?? null],
    ['dateDebut', source.dateDebut?.toISOString() ?? null],
    ['dateFin', source.dateFin?.toISOString() ?? null],
    ['categorie', source.categorie],
    ['priorite', source.priorite],
  ]
  return fields.some(([key, val]) => existing[key] !== val)
}

export async function syncCampagnes(opts: {
  payload: Payload
  reason: 'cron' | 'manual'
}): Promise<SyncResult> {
  const start = Date.now()
  const { payload, reason } = opts
  const result: SyncResult = {
    fetched: 0,
    created: 0,
    updated: 0,
    deactivated: 0,
    errors: 0,
    durationMs: 0,
    sourceMode: 'noop',
  }

  const provider = getProvider()
  result.sourceMode = provider.name

  if (provider.name === 'noop') {
    logger.info({ reason }, 'campagnes.sync.noop')
    result.durationMs = Date.now() - start
    return result
  }

  // Circuit-breaker : si la source a échoué N fois consécutives, on
  // court-circuite ce run pour éviter le bruit et le coût edge. Un run
  // manuel (reason='manual') reset implicitement le compteur via le
  // prochain audit-log avec succès.
  if (reason === 'cron') {
    const breaker = await evaluateCircuitBreaker(payload)
    if (breaker.open) {
      result.circuitBreakerOpen = true
      result.errors++
      result.durationMs = Date.now() - start
      logger.warn(
        { consecutiveFailures: breaker.consecutiveFailures, threshold: breaker.threshold },
        'campagnes.sync.short-circuit',
      )
      return result
    }
  }

  logger.info({ reason, provider: provider.name }, 'campagnes.sync.start')

  let sources: CampagneSource[] = []
  try {
    sources = await provider.fetchActiveCampagnes()
    result.fetched = sources.length
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))
    logger.warn({ error: error.message, provider: provider.name }, 'campagnes.sync.source-down')
    result.errors++
    result.durationMs = Date.now() - start
    // Ne touche pas le cache — données existantes restent affichées
    return result
  }

  // Récupérer toutes les campagnes actives du cache
  const existingResult = await payload.find({
    collection: 'campagnes-donations-cache',
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })
  const existingDocs = existingResult.docs as {
    id: string | number
    externalId: string
    slug: string
    titre: string
    resume: string
    imageUrl?: string | null
    urlOfficielle: string
    montantCible?: number | null
    montantCollecte?: number | null
    dateDebut?: string | null
    dateFin?: string | null
    categorie: string
    priorite: number
    statut: string
    rawSnapshot?: unknown
  }[]

  const existingByExternalId = new Map(existingDocs.map((d) => [d.externalId, d]))
  const sourceExternalIds = new Set(sources.map((s) => s.externalId))
  const now = new Date()

  for (const source of sources) {
    try {
      // Sécurité : whitelist URL
      if (!isUrlWhitelisted(source.urlOfficielle)) {
        logger.warn(
          { externalId: source.externalId, url: source.urlOfficielle },
          'campagnes.sync.url-rejected',
        )
        result.errors++
        continue
      }

      // Sanitization
      const sanitized: CampagneSource = {
        ...source,
        titre: sanitizeText(source.titre).slice(0, 100),
        resume: sanitizeText(source.resume).slice(0, 280),
        imageUrl:
          source.imageUrl && isUrlWhitelisted(source.imageUrl) ? source.imageUrl : undefined,
      }

      const existing = existingByExternalId.get(sanitized.externalId)

      if (existing) {
        // Vérifier si les données ont changé
        const changed = campagneHasChanged(existing, sanitized)
        if (changed || existing.statut !== 'active') {
          await payload.update({
            collection: 'campagnes-donations-cache',
            id: existing.id,
            data: {
              titre: sanitized.titre,
              resume: sanitized.resume,
              imageUrl: sanitized.imageUrl ?? null,
              urlOfficielle: sanitized.urlOfficielle,
              montantCible: sanitized.montantCible ?? null,
              montantCollecte: sanitized.montantCollecte ?? null,
              dateDebut: sanitized.dateDebut?.toISOString() ?? null,
              dateFin: sanitized.dateFin?.toISOString() ?? null,
              categorie: sanitized.categorie,
              priorite: sanitized.priorite,
              statut: 'active',
              lastFetchedAt: now.toISOString(),
              sourceMode: provider.name,
              rawSnapshot: reason === 'manual' ? { source: sanitized } : undefined,
            } as never,
            overrideAccess: true,
          })
          result.updated++
          logger.debug({ externalId: sanitized.externalId }, 'campagnes.sync.updated')
        } else {
          // Même si inchangée, mettre à jour lastFetchedAt pour indiquer qu'elle est toujours active
          await payload.update({
            collection: 'campagnes-donations-cache',
            id: existing.id,
            data: {
              lastFetchedAt: now.toISOString(),
              sourceMode: provider.name,
            },
            overrideAccess: true,
          })
        }
      } else {
        // Créer nouvelle campagne
        await payload.create({
          collection: 'campagnes-donations-cache',
          data: {
            externalId: sanitized.externalId,
            titre: sanitized.titre,
            slug: sanitized.slug,
            resume: sanitized.resume,
            imageUrl: sanitized.imageUrl ?? null,
            urlOfficielle: sanitized.urlOfficielle,
            montantCible: sanitized.montantCible ?? null,
            montantCollecte: sanitized.montantCollecte ?? null,
            dateDebut: sanitized.dateDebut?.toISOString() ?? null,
            dateFin: sanitized.dateFin?.toISOString() ?? null,
            categorie: sanitized.categorie,
            priorite: sanitized.priorite,
            statut: 'active',
            lastFetchedAt: now.toISOString(),
            sourceMode: provider.name,
            rawSnapshot: reason === 'manual' ? { source: sanitized } : undefined,
          } as never,
          overrideAccess: true,
        })
        result.created++
        logger.debug({ externalId: sanitized.externalId }, 'campagnes.sync.created')
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      logger.warn(
        { externalId: source.externalId, error: error.message },
        'campagnes.sync.item-error',
      )
      result.errors++
    }
  }

  // Déactiver les campagnes absentes de la source
  for (const existing of existingDocs) {
    if (existing.statut === 'active' && !sourceExternalIds.has(existing.externalId)) {
      try {
        await payload.update({
          collection: 'campagnes-donations-cache',
          id: existing.id,
          data: {
            statut: 'terminee',
            lastFetchedAt: now.toISOString(),
          } as never,
          overrideAccess: true,
        })
        result.deactivated++
        logger.debug({ externalId: existing.externalId }, 'campagnes.sync.deactivated')
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err))
        logger.warn(
          { externalId: existing.externalId, error: error.message },
          'campagnes.sync.deactivate-error',
        )
        result.errors++
      }
    }
  }

  // Audit log
  try {
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: `system:sync:${reason}`,
        action: 'donations.campagnes.synced',
        targetType: 'campagnes-donations-cache',
        targetId: 'batch',
        payloadDiff: result,
      } as never,
      overrideAccess: true,
    })
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))
    logger.warn({ error: error.message }, 'campagnes.sync.audit-log-failed')
  }

  // Purge rawSnapshot > 30 jours (conforme AC-1)
  try {
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
    const oldDocs = await payload.find({
      collection: 'campagnes-donations-cache',
      where: {
        lastFetchedAt: { less_than: thirtyDaysAgo },
        rawSnapshot: { exists: true },
      },
      limit: 1000,
      overrideAccess: true,
      depth: 0,
    })
    if (oldDocs.docs.length > 0) {
      for (const doc of oldDocs.docs) {
        await payload.update({
          collection: 'campagnes-donations-cache',
          id: doc.id,
          data: { rawSnapshot: null },
          overrideAccess: true,
        })
      }
      logger.info({ purged: oldDocs.docs.length }, 'campagnes.sync.rawSnapshot-purged')
    }
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))
    logger.warn({ error: error.message }, 'campagnes.sync.rawSnapshot-purge-failed')
  }

  result.durationMs = Date.now() - start
  logger.info(
    {
      fetched: result.fetched,
      created: result.created,
      updated: result.updated,
      deactivated: result.deactivated,
      errors: result.errors,
      durationMs: result.durationMs,
    },
    'campagnes.sync.complete',
  )

  return result
}
