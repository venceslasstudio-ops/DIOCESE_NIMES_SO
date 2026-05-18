export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { z } from 'zod'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { logger } from '@/lib/logger'
import { sendPushWithRetry } from '@/lib/push/send-with-retry'
import { resolveRecipients } from '@/lib/notifications/resolve-recipients'
import { isOverloaded, withConcurrencyGuard } from '@/lib/push/concurrency'
import { hashEndpoint } from '@/lib/push/utils'
import type { NotificationType } from '@/lib/notifications/notif-prefs-schema'

const sendBodySchema = z.object({
  payload: z.object({
    title: z.string().max(50),
    body: z.string().max(120),
    icon: z.string().optional(),
    badge: z.string().optional(),
    vibrate: z.array(z.number()).optional(),
    data: z.record(z.string(), z.unknown()).optional(),
    silent: z.boolean().optional(),
  }),
  targets: z.object({
    userIds: z.array(z.number()).optional(),
    paroisseSlugs: z.array(z.string()).optional(),
    notifPref: z.string().optional(),
  }),
  type: z.string().max(30).optional(),
})

/** Map incoming payload type string → NotificationType (story 5.4 + 5.8) */
function payloadTypeToNotifType(type?: string): NotificationType | undefined {
  const map: Record<string, NotificationType> = {
    annonce: 'annonces',
    vie_paroisse: 'vieParoisse',
    'vie-paroisse': 'vieParoisse',
    homelie: 'homelies',
    homélie: 'homelies',
    evenement: 'evenements',
    événement: 'evenements',
    mission: 'missions',
    mission_nouvelle: 'missions',
    intention: 'intentions',
    commentaire: 'commentaires',
    message: 'messages',
  }
  return type ? map[type] : undefined
}

export async function POST(req: NextRequest) {
  // ─── Backpressure ─────────────────────────────────────────────────
  if (isOverloaded()) {
    return NextResponse.json({ error: 'overloaded' }, { status: 503 })
  }

  // ─── Auth ─────────────────────────────────────────────────────────
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  // ─── Body parsing ─────────────────────────────────────────────────
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
  }

  const parsed = sendBodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', issues: parsed.error.issues },
      { status: 400 },
    )
  }

  const { payload: pushPayload, targets, type: payloadType } = parsed.data

  return withConcurrencyGuard(async () => {
    const startMs = performance.now()
    const payload = await getPayload({ config })

    let recipients: Awaited<ReturnType<typeof resolveRecipients>>
    try {
      recipients = await resolveRecipients(payload, {
        userIds: targets.userIds,
        paroisseSlugs: targets.paroisseSlugs,
        notifPref: targets.notifPref,
        notifType: payloadTypeToNotifType(payloadType),
      })
    } catch (err) {
      if (err instanceof Error && err.name === 'RecipientLimitExceeded') {
        return NextResponse.json({ error: err.message }, { status: 413 })
      }
      logger.error(
        { op: 'push.send', err: err instanceof Error ? err.message : String(err) },
        'resolveRecipients failed',
      )
      return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
    }

    const BATCH = 50
    let sent = 0
    let failed = 0
    let expired = 0
    const errors: { userId: number; reason: string }[] = []

    for (let i = 0; i < recipients.length; i += BATCH) {
      const batch = recipients.slice(i, i + BATCH)
      const settled = await Promise.allSettled(
        batch.map(async (user) => {
          if (!user.pushSubscription) {
            return {
              userId: user.id,
              result: { ok: false, reason: 'no-subscription', retriable: false } as const,
            }
          }

          const endpointHash = await hashEndpoint(user.pushSubscription.endpoint)
          const sendStart = performance.now()
          const result = await sendPushWithRetry(user.pushSubscription, pushPayload)
          const durationMs = Math.round(performance.now() - sendStart)

          if (result.ok) {
            logger.info(
              {
                op: 'push.send',
                userId: user.id,
                statusCode: result.statusCode,
                retries: result.retries,
                durationMs,
                payloadType,
                endpointHash,
              },
              'push.send',
            )
          } else {
            logger.warn(
              {
                op: 'push.send.failed',
                userId: user.id,
                reason: result.reason,
                retries: result.retries,
                statusCode: result.statusCode,
                durationMs,
                payloadType,
                endpointHash,
              },
              'push.send.failed',
            )
          }

          if (!result.ok && (result.reason === 'expired' || result.reason === 'invalid')) {
            try {
              await payload.update({
                collection: 'utilisateurs',
                id: user.id,
                data: { pushSubscription: null },
                context: { skipNotificationHook: true },
              })
              logger.info(
                {
                  op: 'push.send.cleanup',
                  userId: user.id,
                  reason: result.reason,
                  statusCode: result.statusCode,
                },
                'push.send.cleanup',
              )
            } catch (cleanupErr) {
              logger.error(
                {
                  op: 'push.send.cleanup',
                  userId: user.id,
                  err: cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr),
                },
                'push cleanup failed',
              )
            }
          }

          return { userId: user.id, result }
        }),
      )

      for (const s of settled) {
        if (s.status === 'fulfilled') {
          const { result } = s.value
          if (result.ok) {
            sent++
          } else {
            failed++
            if (result.reason === 'expired' || result.reason === 'invalid') {
              expired++
            }
            errors.push({ userId: s.value.userId, reason: result.reason })
          }
        } else {
          failed++
          errors.push({ userId: -1, reason: String(s.reason) })
        }
      }
    }

    const durationMs = Math.round(performance.now() - startMs)
    logger.info(
      {
        op: 'push.send.fanout.summary',
        total: recipients.length,
        sent,
        failed,
        expired,
        cleanupCount: expired,
        durationMs,
        payloadType,
      },
      'push.send.fanout.summary',
    )

    return NextResponse.json({
      total: recipients.length,
      sent,
      failed,
      expired,
      errors,
    })
  })
}
