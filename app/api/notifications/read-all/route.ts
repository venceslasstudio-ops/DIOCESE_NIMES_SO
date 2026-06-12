import { revalidateTag } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getEnv } from '@/lib/env'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'
import { markAllNotificationsRead } from '@/lib/notifications/queries'

export const dynamic = 'force-dynamic'

/**
 * POST /api/notifications/read-all
 *
 * Marque toutes les notifications du user comme lues.
 * Rate-limit : 5 req / 60 s / userId.
 */
export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin')
  if (origin !== getEnv().NEXT_PUBLIC_SITE_URL) {
    return NextResponse.json(
      { error: 'Origin invalide' },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  // Rate-limit
  const rateLimit = await checkKVRateLimit(String(user.id), 5, 60, 'notif_read_all')
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Trop de requêtes. Réessayez plus tard.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(rateLimit.retryAfterSeconds),
          'Cache-Control': 'private, no-store',
        },
      },
    )
  }

  try {
    const payload = await getPayload({ config })
    const count = await markAllNotificationsRead(payload, user.id)

    logger.info({ userId: user.id, count }, 'notification.read_all')

    // Invalide le badge cloche caché de l'espace contributeur.
    revalidateTag(`c-alerts-${String(user.id)}`)

    return NextResponse.json({ ok: true, count })
  } catch (err) {
    logger.error(
      {
        op: 'notification.read_all',
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
      },
      'notification.read_all.error',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
