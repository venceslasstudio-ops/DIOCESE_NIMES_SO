import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { logger } from '@/lib/logger'
import { countUnreadNotifications } from '@/lib/notifications/queries'

export const dynamic = 'force-dynamic'

const MAX_BADGE = 99

/**
 * GET /api/notifications/unread-count
 *
 * Compteur léger pour le badge navbar.
 * Cache : private, max-age=10, stale-while-revalidate=30.
 */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    // Visiteur déconnecté : le badge vaut 0, ce n'est pas une erreur. Renvoyer
    // 401 polluait la console et faisait échouer le poller à chaque page
    // publique. 200 {unreadCount:0} est la réponse correcte pour un anonyme.
    return NextResponse.json(
      { unreadCount: 0, plus: false },
      {
        headers: {
          'Cache-Control': 'private, no-store',
        },
      },
    )
  }

  try {
    const payload = await getPayload({ config })
    const totalDocs = await countUnreadNotifications(payload, user.id)

    const unreadCount = Math.min(totalDocs, MAX_BADGE)
    const plus = totalDocs > MAX_BADGE

    return NextResponse.json(
      { unreadCount: plus ? 99 : unreadCount, plus },
      {
        headers: {
          'Cache-Control': 'private, max-age=10, stale-while-revalidate=30',
        },
      },
    )
  } catch (err) {
    logger.error(
      {
        op: 'notification.unread_count',
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
      },
      'notification.unread_count.error',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      {
        status: 500,
        headers: {
          'Cache-Control': 'private, no-store',
        },
      },
    )
  }
}
