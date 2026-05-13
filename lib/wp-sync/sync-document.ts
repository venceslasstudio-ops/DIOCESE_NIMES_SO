import type { Payload } from 'payload'
import { getWpSyncProvider } from './get-provider'
import { annonceToWpInput } from './mappers/annonce-to-wp'
import { evenementToWpInput } from './mappers/evenement-to-wp'
import { homelieToWpInput } from './mappers/homelie-to-wp'
import { getEnv } from '../env'
import { logger } from '../logger'
import { logWpSyncAudit } from './audit'
import { extractHttpStatus, isUnrecoverableHttpStatus, isValidWpPostId } from './errors'

// Le lock applicatif Map<> a été retiré : Cloudflare Pages est stateless,
// le lock ne protégeait rien entre instances. L'idempotence est assurée
// par la lookup `wpPostId` côté provider (create-or-update) et par le
// statut `disabled` qui short-circuit la double exécution.

function targetTypeFromCollection(collection: string): 'annonce' | 'evenement' | 'homelie' {
  if (collection === 'evenements') return 'evenement'
  if (collection === 'homelies') return 'homelie'
  return 'annonce'
}

function isRecentSync(wpSynced: Record<string, unknown>): boolean {
  const syncedAt = wpSynced.syncedAt as string | undefined
  if (!syncedAt) return false
  const elapsed = Date.now() - new Date(syncedAt).getTime()
  return elapsed >= 0 && elapsed < 30_000
}

export async function syncDocumentToWp(opts: {
  collection: 'annonces' | 'evenements' | 'homelies'
  docId: string
  action: 'create' | 'update' | 'delete'
  payload: Payload
  reason: 'hook-after-change' | 'manual' | 'retry-cron'
  resetAttempts?: boolean
}): Promise<{ status: 'success' | 'failure' | 'skipped'; wpPostId?: string; error?: string }> {
  const { collection, docId, action, payload, reason, resetAttempts } = opts
  logger.info({ collection, docId, action, reason }, 'WP Sync: start')

  try {
    const settings = await payload.findGlobal({ slug: 'settings' })
    const settingsData = settings as unknown as Record<string, unknown>
    const wpSyncEnabled = settingsData.wpSyncEnabled === true
    const authMode = (settingsData.wpAuthMode as string | undefined) ?? 'application-password'
    const provider = getWpSyncProvider(wpSyncEnabled, authMode)

    const doc = await payload.findByID({ collection, id: docId, depth: 1, disableErrors: true })
    if (!doc) {
      return { status: 'skipped' as const, error: 'Document not found' }
    }

    const docData = doc as unknown as Record<string, unknown>
    const wpSynced = (docData.wpSynced as Record<string, unknown> | undefined) ?? {}
    const currentWpPostId = wpSynced.wpPostId as string | undefined
    const currentStatus = (wpSynced.status as string | undefined) ?? 'pending'
    let attemptCount = (wpSynced.attemptCount as number | undefined) ?? 0

    if (currentStatus === 'disabled') {
      return { status: 'skipped' as const }
    }

    // Anti echo-loop : éviter de re-sync immédiatement après une mise à jour du flag wpSynced
    if (reason === 'hook-after-change' && currentStatus === 'synced' && isRecentSync(wpSynced)) {
      return { status: 'skipped' as const, error: 'Recently synced — skipping echo' }
    }

    if (resetAttempts) {
      attemptCount = 0
    }

    if (!wpSyncEnabled) {
      await logToQueue(
        payload,
        collection,
        docId,
        attemptCount + 1,
        'skipped',
        0,
        undefined,
        undefined,
        'WP sync disabled',
        0,
      )
      await logWpSyncAudit(payload, {
        action: 'wp.sync.skipped',
        targetId: docId,
        targetType: targetTypeFromCollection(collection),
        extra: { reason: 'kill-switch' },
      })
      return { status: 'skipped' as const }
    }

    const docStatus = docData.statut as string | undefined
    if (docStatus !== 'published' && action !== 'delete') {
      await logToQueue(
        payload,
        collection,
        docId,
        attemptCount + 1,
        'skipped',
        0,
        undefined,
        undefined,
        `Doc status is "${docStatus ?? 'unknown'}", not published`,
        0,
      )
      await logWpSyncAudit(payload, {
        action: 'wp.sync.skipped',
        targetId: docId,
        targetType: targetTypeFromCollection(collection),
        extra: { reason: 'not-published', docStatus },
      })
      return { status: 'skipped' as const }
    }

    const env = getEnv()
    const siteUrl = env.NEXT_PUBLIC_SITE_URL

    const start = Date.now()

    if (action === 'delete') {
      try {
        if (currentWpPostId) {
          await provider.delete(currentWpPostId)
        }
        await payload.update({
          collection,
          id: docId,
          data: {
            wpSynced: {
              ...wpSynced,
              status: 'skipped',
              lastAttemptAt: new Date().toISOString(),
              attemptCount: attemptCount + 1,
            },
          },
          overrideAccess: true,
        })
        await logToQueue(
          payload,
          collection,
          docId,
          attemptCount + 1,
          'success',
          200,
          undefined,
          undefined,
          undefined,
          Date.now() - start,
        )
        return { status: 'success' as const }
      } catch (delErr) {
        const errMsg = delErr instanceof Error ? delErr.message : String(delErr)
        const httpStatus = extractHttpStatus(delErr) ?? 500
        // Si WP renvoie 404 sur delete, c'est OK (déjà supprimé). On marque le doc comme désactivé.
        const unrecoverable = isUnrecoverableHttpStatus(httpStatus)
        await payload.update({
          collection,
          id: docId,
          data: {
            wpSynced: {
              ...wpSynced,
              status: unrecoverable ? 'disabled' : 'failed',
              lastAttemptAt: new Date().toISOString(),
              attemptCount: attemptCount + 1,
              lastError: errMsg,
            },
          },
          overrideAccess: true,
        })
        await logToQueue(
          payload,
          collection,
          docId,
          attemptCount + 1,
          unrecoverable ? 'skipped' : 'failure',
          httpStatus,
          undefined,
          undefined,
          errMsg,
          Date.now() - start,
        )
        await logWpSyncAudit(payload, {
          action: unrecoverable ? 'wp.sync.skipped' : 'wp.sync.failure',
          targetId: docId,
          targetType: targetTypeFromCollection(collection),
          extra: { error: errMsg, attemptCount: attemptCount + 1, httpStatus, unrecoverable },
        })
        return { status: unrecoverable ? 'skipped' : 'failure', error: errMsg }
      }
    }

    let wpInput
    if (collection === 'annonces') {
      wpInput = annonceToWpInput(doc as Parameters<typeof annonceToWpInput>[0], siteUrl)
    } else if (collection === 'evenements') {
      wpInput = evenementToWpInput(doc as Parameters<typeof evenementToWpInput>[0], siteUrl)
    } else {
      wpInput = homelieToWpInput(doc as Parameters<typeof homelieToWpInput>[0], siteUrl)
    }

    try {
      let result
      if (currentWpPostId) {
        result = await provider.update(currentWpPostId, wpInput)
      } else {
        result = await provider.create(wpInput)
      }

      // Si le provider renvoie un wpPostId invalide (ex: sentinel "noop" si
      // un provider de dev est activé par erreur en prod), on ne persiste
      // PAS le flag pour ne pas corrompre l'état du doc.
      const rawWpPostId: unknown = result.wpPostId
      if (!isValidWpPostId(rawWpPostId)) {
        const errMsg = `Provider returned invalid wpPostId: ${String(rawWpPostId)}`
        logger.warn(
          { collection, docId, wpPostId: rawWpPostId },
          'WP Sync: invalid wpPostId from provider — not persisting',
        )
        await logToQueue(
          payload,
          collection,
          docId,
          attemptCount + 1,
          'skipped',
          result.httpStatus,
          wpInput,
          result,
          errMsg,
          Date.now() - start,
        )
        await logWpSyncAudit(payload, {
          action: 'wp.sync.skipped',
          targetId: docId,
          targetType: targetTypeFromCollection(collection),
          extra: { reason: 'invalid-wpPostId', wpPostId: rawWpPostId },
        })
        return { status: 'skipped' as const, error: errMsg }
      }

      await payload.update({
        collection,
        id: docId,
        data: {
          wpSynced: {
            ...wpSynced,
            status: 'synced',
            wpPostId: result.wpPostId,
            wpUrl: result.wpUrl,
            lastAttemptAt: new Date().toISOString(),
            syncedAt: new Date().toISOString(),
            attemptCount: attemptCount + 1,
            lastError: null,
          },
        },
        overrideAccess: true,
      })

      await logToQueue(
        payload,
        collection,
        docId,
        attemptCount + 1,
        'success',
        result.httpStatus,
        wpInput,
        result,
        undefined,
        Date.now() - start,
      )
      await logWpSyncAudit(payload, {
        action: 'wp.sync.success',
        targetId: docId,
        targetType: targetTypeFromCollection(collection),
        extra: { wpPostId: result.wpPostId, httpStatus: result.httpStatus },
      })
      return { status: 'success' as const, wpPostId: result.wpPostId }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err)
      const httpStatus = extractHttpStatus(err)
      const unrecoverable = isUnrecoverableHttpStatus(httpStatus)
      const is4xx = typeof httpStatus === 'number' && httpStatus >= 400 && httpStatus < 500

      // 401/403/404/410/422 → on passe le doc en `disabled` immédiatement
      // pour casser la boucle de retry et éviter un ban IP côté WP.
      await payload.update({
        collection,
        id: docId,
        data: {
          wpSynced: {
            ...wpSynced,
            status: unrecoverable ? 'disabled' : 'failed',
            lastAttemptAt: new Date().toISOString(),
            attemptCount: attemptCount + 1,
            lastError: errMsg,
          },
        },
        overrideAccess: true,
      })

      await logToQueue(
        payload,
        collection,
        docId,
        attemptCount + 1,
        unrecoverable ? 'skipped' : 'failure',
        is4xx ? httpStatus : 500,
        wpInput,
        undefined,
        errMsg,
        Date.now() - start,
      )
      await logWpSyncAudit(payload, {
        action: unrecoverable ? 'wp.sync.skipped' : 'wp.sync.failure',
        targetId: docId,
        targetType: targetTypeFromCollection(collection),
        extra: { error: errMsg, attemptCount: attemptCount + 1, httpStatus, unrecoverable },
      })

      if (unrecoverable) {
        logger.warn(
          { collection, docId, httpStatus, error: errMsg },
          'WP Sync: unrecoverable error — doc disabled',
        )
        return { status: 'skipped' as const, error: errMsg }
      }

      if (attemptCount + 1 >= 5) {
        logger.error({ collection, docId, error: errMsg }, 'WP Sync: max retries reached')
      }

      return { status: 'failure' as const, error: errMsg }
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err)
    logger.error({ collection, docId, error: errMsg }, 'WP Sync: unexpected error')
    return { status: 'failure' as const, error: errMsg }
  }
}

async function logToQueue(
  payload: Payload,
  sourceCollection: 'annonces' | 'evenements' | 'homelies',
  sourceDocId: string,
  attemptNumber: number,
  status: 'success' | 'failure' | 'skipped',
  httpStatus: number,
  requestPayload: unknown,
  responsePayload: unknown,
  errorMessage: string | undefined,
  durationMs: number,
): Promise<void> {
  try {
    await payload.create({
      collection: 'wp-sync-queue',
      data: {
        sourceCollection,
        sourceDocId,
        attemptNumber,
        status,
        httpStatus,
        requestPayload: requestPayload
          ? (JSON.parse(JSON.stringify(requestPayload)) as Record<string, unknown>)
          : undefined,
        responsePayload: responsePayload
          ? (JSON.parse(JSON.stringify(responsePayload)) as Record<string, unknown>)
          : undefined,
        errorMessage,
        durationMs,
      },
      overrideAccess: true,
    })
  } catch (err) {
    logger.error({ err, sourceCollection, sourceDocId }, 'WP Sync: failed to log to queue')
  }
}
