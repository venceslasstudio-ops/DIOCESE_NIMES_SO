export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { logger } from '@/lib/logger'
import { composeDigest, currentWeekISO } from '@/lib/notifications/compose-digest'
import { digestRecipientFromUser } from '@/lib/notifications/digest-recipients'
import { sendDigestPilot } from '@/lib/notifications/send-digest-pilot'
import { createNotification } from '@/lib/notifications/create-notification'
import type { DigestRun } from '@/payload-types'

const MAX_PILOT = 10

export async function POST(req: NextRequest) {
  // ─── Auth ──────────────────────────────────────────────────────────────────
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const cronSource = req.headers.get('x-cron-source')
  logger.info({ cronSource }, 'digest.compose.start_request')

  const payload = await getPayload({ config })
  const weekISO = currentWeekISO()

  logger.info({ weekISO }, 'digest.compose.start')

  // ─── Idempotence — un seul run par semaine ISO ──────────────────────────────
  const existingResult = await payload.find({
    collection: 'digest-runs',
    where: { weekISO: { equals: weekISO } },
    limit: 1,
  })

  const existing = existingResult.docs[0]
  if (existing) {
    // 'composing' included: a concurrent call should not spawn a second run (the unique DB constraint
    // would reject it anyway, but returning early is cleaner and avoids a 500).
    const idempotentStatuses = [
      'composing',
      'awaiting_validation',
      'validated',
      'sending',
      'sent',
    ] as const
    const status = existing.status as string
    if (idempotentStatuses.includes(status as (typeof idempotentStatuses)[number])) {
      logger.info({ weekISO, runId: existing.id, status }, 'digest.compose.already_composed')
      return NextResponse.json({
        ok: true,
        action: 'already_composed',
        weekISO,
        runId: existing.id,
      })
    }
  }

  // ─── Créer le DigestRun en statut composing ─────────────────────────────────
  let run: DigestRun
  try {
    run = await payload.create({
      collection: 'digest-runs',
      data: {
        weekISO,
        composedAt: new Date().toISOString(),
        status: 'composing',
        recipientsCount: 0,
        errorCount: 0,
        successCount: 0,
      },
    })
  } catch (err) {
    logger.error({ err, weekISO }, 'digest.compose.create_run_error')
    return NextResponse.json({ error: 'Impossible de créer le DigestRun' }, { status: 500 })
  }

  const startMs = Date.now()

  try {
    // ─── Composition ────────────────────────────────────────────────────────
    const snapshot = await composeDigest(payload, weekISO)

    if (snapshot.isEmpty) {
      logger.info({ weekISO, runId: run.id }, 'digest.skipped.empty')
      await payload.update({
        collection: 'digest-runs',
        id: run.id,
        data: { status: 'cancelled', cancelledReason: 'empty_snapshot' },
      })
      return NextResponse.json({ ok: true, action: 'skipped_empty', weekISO, runId: run.id })
    }

    // ─── Groupe pilote ───────────────────────────────────────────────────────
    const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
    const digestPilotRaw = Array.isArray(settings.digestPilotEmails)
      ? (settings.digestPilotEmails as { email?: string }[])
      : []
    const pilotEmails: string[] = digestPilotRaw
      .map((e) => e.email)
      .filter((email): email is string => Boolean(email))

    const { docs: adminDocs } = await payload.find({
      collection: 'utilisateurs',
      where: {
        and: [{ role: { in: ['super-admin', 'pretre'] } }, { archived: { not_equals: true } }],
      },
      limit: MAX_PILOT,
      depth: 0,
      select: {
        email: true,
        nom: true,
        archived: true,
        emailDigestOptIn: true,
        notifPrefs: true,
        paroisse: true,
        paroissesContrib: true,
      },
    })

    const pilotFromRoles = adminDocs
      .map((u) => digestRecipientFromUser(u, { requireOptIn: false }))
      .filter((r) => r !== null)
      .slice(0, MAX_PILOT)

    // Ajouter les emails additionnels depuis Settings (dédupliqués)
    const existingEmails = new Set(pilotFromRoles.map((r) => r.email))
    const extraRecipients = pilotEmails
      .filter((email) => !existingEmails.has(email))
      .slice(0, MAX_PILOT - pilotFromRoles.length)
      .map((email, idx) => ({
        id: -(idx + 1),
        email,
        firstName: 'Relecteur',
        followedParoisseSlugs: [] as string[],
      }))

    const allPilotRecipients = [...pilotFromRoles, ...extraRecipients].slice(0, MAX_PILOT)

    if (allPilotRecipients.length === 0) {
      logger.error({ weekISO, runId: run.id }, 'digest.pilot.no_recipients')
      await payload.update({
        collection: 'digest-runs',
        id: run.id,
        data: { status: 'cancelled', cancelledReason: 'no_pilot_recipients' },
      })
      return NextResponse.json(
        { ok: false, action: 'cancelled_no_pilot', weekISO, runId: run.id },
        { status: 500 },
      )
    }

    // ─── Mettre à jour DigestRun avec snapshot ─────────────────────────────
    await payload.update({
      collection: 'digest-runs',
      id: run.id,
      data: {
        previewSnapshot: snapshot as unknown as Record<string, unknown>,
        pilotRecipientIds: allPilotRecipients
          .filter((r) => r.id > 0)
          .map((r) => ({ userId: r.id })),
      },
    })

    // ─── Envoi emails pilote ─────────────────────────────────────────────────
    if (allPilotRecipients.length > 0) {
      await sendDigestPilot(run.id, snapshot, allPilotRecipients)
    }

    // ─── Notifications in-app pour les users pilote ──────────────────────────
    for (const recipient of allPilotRecipients.filter((r) => r.id > 0)) {
      try {
        await createNotification(payload, {
          userId: recipient.id,
          type: 'systeme',
          title: 'Digest hebdomadaire à valider',
          body: `Le digest ${weekISO} est prêt — validez-le avant 21h00.`,
          url: `/admin/digest/${run.id.toString()}`,
          groupKey: `digest-validation-${weekISO}`,
        })
      } catch (err) {
        logger.warn({ err, userId: recipient.id, runId: run.id }, 'digest.pilot.notif_error')
      }
    }

    // ─── Statut final ────────────────────────────────────────────────────────
    const durationMs = Date.now() - startMs
    await payload.update({
      collection: 'digest-runs',
      id: run.id,
      data: {
        status: 'awaiting_validation',
        recipientsCount: allPilotRecipients.length,
      },
    })

    logger.info(
      { weekISO, runId: run.id, durationMs, totalItems: snapshot.totalCount },
      'digest.compose.done',
    )

    return NextResponse.json({
      ok: true,
      action: 'composed',
      weekISO,
      runId: run.id,
      pilotCount: allPilotRecipients.length,
      totalItems: snapshot.totalCount,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    logger.error({ err, weekISO, runId: run.id }, 'digest.compose.error')

    try {
      await payload.update({
        collection: 'digest-runs',
        id: run.id,
        data: { status: 'error', cancelledReason: message.slice(0, 1000) },
      })
    } catch (updateErr) {
      logger.error({ updateErr }, 'digest.compose.update_error_status_failed')
    }

    return NextResponse.json(
      { error: 'Erreur lors de la composition du digest', detail: message },
      { status: 500 },
    )
  }
}
