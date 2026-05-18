export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { logger } from '@/lib/logger'
import { sendPush } from '@/lib/push/send-push'
import { hashEndpoint } from '@/lib/push/utils'

const CLEANUP_LIMIT = 500

export async function POST(req: NextRequest) {
  // ─── Auth ─────────────────────────────────────────────────────────
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [{ archived: { equals: false } }, { pushSubscription: { not_equals: null } }],
    },
    limit: CLEANUP_LIMIT,
    select: { pushSubscription: true },
    depth: 0,
  })

  const withSubscription = docs.filter((u) => {
    const sub = u.pushSubscription
    return sub && typeof sub === 'object' && 'endpoint' in sub
  })

  let scanned = 0
  let cleaned = 0
  let errors = 0

  for (const user of withSubscription) {
    scanned++
    const sub = user.pushSubscription as {
      endpoint: string
      keys: { p256dh: string; auth: string }
    }
    const endpointHash = await hashEndpoint(sub.endpoint)

    try {
      const result = await sendPush(sub, {
        title: '',
        body: '',
        silent: true,
      })

      if (!result.ok && (result.reason === 'expired' || result.reason === 'invalid')) {
        await payload.update({
          collection: 'utilisateurs',
          id: user.id,
          data: { pushSubscription: null },
          context: { skipNotificationHook: true },
        })
        cleaned++
        logger.info(
          {
            op: 'push.cleanup',
            userId: user.id,
            reason: result.reason,
            statusCode: result.statusCode,
            endpointHash,
          },
          'push.cleanup',
        )
      }
    } catch (err) {
      errors++
      logger.error(
        {
          op: 'push.cleanup.error',
          userId: user.id,
          err: err instanceof Error ? err.message : String(err),
          endpointHash,
        },
        'push.cleanup.error',
      )
    }
  }

  return NextResponse.json({ scanned, cleaned, errors })
}
