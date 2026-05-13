import type { Payload } from 'payload'

import { logger } from '../logger'

/**
 * Circuit-breaker pour le sync campagnes diocèse.
 *
 * Si la source (API ou scraping) échoue N fois consécutives, on log un
 * `error` structuré que Sentry/Datadog peuvent remonter en alerte et on
 * court-circuite le prochain cron pour éviter le bruit. Le compteur est
 * dérivé des audit-logs déjà émis par `syncCampagnes` — pas de schéma
 * supplémentaire à migrer.
 *
 * Critères de "failure" :
 *   - dernier audit-log a `payloadDiff.fetched === 0` ET `payloadDiff.errors > 0`
 *     (cas "source-down" : provider.fetchActiveCampagnes a throw).
 */

const DEFAULT_FAILURE_THRESHOLD = Number(process.env.CAMPAGNES_BREAKER_THRESHOLD ?? 5)

interface SyncAuditLog {
  id: string | number
  createdAt: string
  payloadDiff?: {
    fetched?: number
    errors?: number
    created?: number
    updated?: number
    deactivated?: number
  }
}

export async function countConsecutiveSyncFailures(payload: Payload): Promise<number> {
  try {
    const recent = await payload.find({
      collection: 'audit-logs',
      where: {
        action: { equals: 'donations.campagnes.synced' },
      },
      sort: '-createdAt',
      limit: DEFAULT_FAILURE_THRESHOLD + 1,
      depth: 0,
      overrideAccess: true,
    })
    const docs = (recent.docs as unknown as SyncAuditLog[] | undefined) ?? []
    let count = 0
    for (const doc of docs) {
      const diff = doc.payloadDiff
      const isFailure = !!diff && (diff.fetched ?? 0) === 0 && (diff.errors ?? 0) > 0
      if (isFailure) {
        count += 1
      } else {
        break
      }
    }
    return count
  } catch (err) {
    logger.warn({ err }, 'campagnes.breaker.count-failed')
    return 0
  }
}

export interface CircuitDecision {
  open: boolean
  consecutiveFailures: number
  threshold: number
}

export async function evaluateCircuitBreaker(payload: Payload): Promise<CircuitDecision> {
  const consecutiveFailures = await countConsecutiveSyncFailures(payload)
  const open = consecutiveFailures >= DEFAULT_FAILURE_THRESHOLD
  if (open) {
    logger.error(
      { consecutiveFailures, threshold: DEFAULT_FAILURE_THRESHOLD },
      'campagnes.breaker.open',
    )
  }
  return { open, consecutiveFailures, threshold: DEFAULT_FAILURE_THRESHOLD }
}
