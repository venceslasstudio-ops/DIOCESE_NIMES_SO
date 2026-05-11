export const runtime = 'nodejs'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { logger } from '@/lib/logger'
import { enqueueNotification } from '@/lib/notifications/notification-queue'
import type { Evenement } from '@/payload-types'

interface RemindersSent {
  J7?: string
  J1?: string
}

const WINDOW_HALF_DAY = 12 * 60 * 60 * 1000

/**
 * POST /api/cron/event-reminders
 *
 * Déclenché chaque jour à 09:00 Europe/Paris.
 * - Événements à J-7 (±12h) → push rappel
 * - Événements à J-1 (±12h) → push rappel
 * Idempotence : champ `remindersSent.J7` / `remindersSent.J1` sur l'événement.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const startMs = performance.now()
  const payload = await getPayload({ config })
  const now = Date.now()

  const j7Low = new Date(now + 6.5 * 24 * 60 * 60 * 1000)
  const j7High = new Date(now + 7.5 * 24 * 60 * 60 * 1000)
  const j1Low = new Date(now + 0.5 * 24 * 60 * 60 * 1000)
  const j1High = new Date(now + 1.5 * 24 * 60 * 60 * 1000)

  const { docs: j7Events } = await payload.find({
    collection: 'evenements',
    where: {
      and: [
        { statut: { equals: 'published' } },
        { dateDebut: { greater_than_equal: j7Low.toISOString() } },
        { dateDebut: { less_than_equal: j7High.toISOString() } },
      ],
    },
    limit: 200,
    depth: 1,
  })

  const { docs: j1Events } = await payload.find({
    collection: 'evenements',
    where: {
      and: [
        { statut: { equals: 'published' } },
        { dateDebut: { greater_than_equal: j1Low.toISOString() } },
        { dateDebut: { less_than_equal: j1High.toISOString() } },
      ],
    },
    limit: 200,
    depth: 1,
  })

  let j7Sent = 0
  let j7Skipped = 0
  let j1Sent = 0
  let j1Skipped = 0

  for (const event of j7Events as Evenement[]) {
    const reminders = (event as unknown as { remindersSent?: RemindersSent }).remindersSent ?? {}
    if (reminders.J7) {
      j7Skipped++
      continue
    }

    const paroisseSlugs = (event.paroisses ?? [])
      .map((p) => (typeof p === 'object' && p !== null ? (p as { slug: string }).slug : null))
      .filter((s): s is string => Boolean(s))

    try {
      await enqueueNotification({
        type: 'événement',
        title: `📅 Rappel J-7 : ${event.titre}`,
        body: `Dans 7 jours — ${new Date(event.dateDebut).toLocaleDateString('fr-FR')}`,
        url: `/communaute/calendrier`,
        targetParoisses: paroisseSlugs,
        targetNotifPref: 'evenements',
      })

      await payload.update({
        collection: 'evenements',
        id: event.id,
        data: { remindersSent: { ...reminders, J7: new Date().toISOString() } as unknown as never },
        context: { skipNotificationHook: true },
      })
      j7Sent++
    } catch (err) {
      logger.error({ err, evenementId: event.id }, 'Erreur rappel J-7')
    }
  }

  for (const event of j1Events as Evenement[]) {
    const reminders = (event as unknown as { remindersSent?: RemindersSent }).remindersSent ?? {}
    if (reminders.J1) {
      j1Skipped++
      continue
    }

    const paroisseSlugs = (event.paroisses ?? [])
      .map((p) => (typeof p === 'object' && p !== null ? (p as { slug: string }).slug : null))
      .filter((s): s is string => Boolean(s))

    try {
      await enqueueNotification({
        type: 'événement',
        title: `📅 Rappel J-1 : ${event.titre}`,
        body: `Demain — ${new Date(event.dateDebut).toLocaleDateString('fr-FR')}`,
        url: `/communaute/calendrier`,
        targetParoisses: paroisseSlugs,
        targetNotifPref: 'evenements',
      })

      await payload.update({
        collection: 'evenements',
        id: event.id,
        data: { remindersSent: { ...reminders, J1: new Date().toISOString() } as unknown as never },
        context: { skipNotificationHook: true },
      })
      j1Sent++
    } catch (err) {
      logger.error({ err, evenementId: event.id }, 'Erreur rappel J-1')
    }
  }

  const durationMs = Math.round(performance.now() - startMs)
  logger.info({ op: 'cron.event-reminders', j7Sent, j7Skipped, j1Sent, j1Skipped, durationMs }, 'Cron event-reminders terminé')

  return NextResponse.json({ ok: true, j7Sent, j7Skipped, j1Sent, j1Skipped, durationMs })
}
