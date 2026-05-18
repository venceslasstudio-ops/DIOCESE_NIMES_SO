export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { logger } from '@/lib/logger'
import { cleanupOldNotifications } from '@/lib/notifications/queries'

const READ_DAYS = 30
const UNREAD_DAYS = 90
const BATCH_LIMIT = 5000

/**
 * POST /api/cron/notifications-cleanup
 *
 * Nettoyage quotidien des notifications vieillies :
 * - Lus > 30 jours → delete
 * - Non lus > 90 jours → delete
 *
 * Auth : Bearer CRON_INTERNAL_TOKEN.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const startMs = performance.now()
  const payload = await getPayload({ config })

  const now = new Date()
  const readCutoff = new Date(now)
  readCutoff.setDate(readCutoff.getDate() - READ_DAYS)
  const unreadCutoff = new Date(now)
  unreadCutoff.setDate(unreadCutoff.getDate() - UNREAD_DAYS)

  let deleted = 0

  try {
    deleted = await cleanupOldNotifications(payload, {
      readCutoff: readCutoff.toISOString(),
      unreadCutoff: unreadCutoff.toISOString(),
      limit: BATCH_LIMIT,
    })

    const durationMs = Math.round(performance.now() - startMs)
    logger.info({ scanned: deleted, deleted, durationMs }, 'notification.cleanup')

    return NextResponse.json({ scanned: deleted, deleted, durationMs })
  } catch (err) {
    const durationMs = Math.round(performance.now() - startMs)
    logger.error(
      {
        op: 'notification.cleanup',
        scanned: deleted,
        deleted,
        durationMs,
        err: err instanceof Error ? err.message : String(err),
      },
      'notification.cleanup.error',
    )
    return NextResponse.json(
      { error: 'Erreur interne', scanned: deleted, deleted, durationMs },
      { status: 500 },
    )
  }
}
