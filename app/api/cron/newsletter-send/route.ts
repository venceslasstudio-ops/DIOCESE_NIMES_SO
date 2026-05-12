export const runtime = 'nodejs'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { logger } from '@/lib/logger'
import { currentWeekISO } from '@/lib/notifications/compose-digest'
import { getDigestRecipients } from '@/lib/notifications/digest-recipients'
import { sendDigestBatch } from '@/lib/notifications/send-digest-batch'
import { createNotification } from '@/lib/notifications/create-notification'
import type { Utilisateur } from '@/payload-types'
import type { DigestSnapshot } from '@/lib/notifications/digest-types'

const ERROR_THRESHOLD = 0.1

export async function POST(req: NextRequest) {
  // ─── Auth ──────────────────────────────────────────────────────────────────
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const payload = await getPayload({ config })
  const weekISO = currentWeekISO()

  // ─── Lookup DigestRun ───────────────────────────────────────────────────────
  const { docs } = await payload.find({
    collection: 'digest-runs',
    where: { weekISO: { equals: weekISO } },
    limit: 1,
  })
  const run = docs[0]

  if (!run) {
    logger.warn({ weekISO }, 'digest.send.no_run')
    return NextResponse.json({ ok: true, action: 'no_run', reason: 'cron_compose_skipped' })
  }

  // ─── Idempotence ────────────────────────────────────────────────────────────
  if (run.status === 'sent') {
    return NextResponse.json({ ok: true, action: 'already_sent' })
  }

  // ─── Gardes d'état ──────────────────────────────────────────────────────────
  if (run.status === 'composing') {
    logger.error({ weekISO, runId: run.id }, 'digest.send.still_composing')
    return NextResponse.json({ ok: true, action: 'still_composing', runId: run.id })
  }

  if (run.status === 'cancelled') {
    logger.info({ weekISO, runId: run.id, reason: run.cancelledReason }, 'digest.send.cancelled')
    return NextResponse.json({ ok: true, action: 'cancelled' })
  }

  // ─── Auto-validate si awaiting_validation ───────────────────────────────────
  if (run.status === 'awaiting_validation') {
    const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
    const autoHours =
      (settings as unknown as { digestAutoValidateAfterHours?: number })
        .digestAutoValidateAfterHours ?? 0

    if (autoHours > 0 && run.composedAt) {
      const deadlineMs = new Date(run.composedAt).getTime() + autoHours * 3_600_000
      if (Date.now() >= deadlineMs) {
        logger.info({ weekISO, runId: run.id, autoHours }, 'digest.auto_validated')
        await payload.update({
          collection: 'digest-runs',
          id: run.id,
          data: { status: 'validated', validatedBy: null, validatedAt: new Date().toISOString() },
        })
        // Tombe dans le bloc validated ci-dessous
      } else {
        logger.error({ weekISO, runId: run.id }, 'digest.send.skipped_unvalidated')
        await notifySuperAdmins(
          payload,
          `Digest non validé — envoi annulé (${weekISO})`,
          `/admin/collections/digest-runs/${run.id.toString()}`,
        )
        return NextResponse.json({ ok: true, action: 'skipped_unvalidated' })
      }
    } else {
      logger.error({ weekISO, runId: run.id }, 'digest.send.skipped_unvalidated')
      await notifySuperAdmins(
        payload,
        `Digest non validé — envoi annulé (${weekISO})`,
        `/admin/collections/digest-runs/${run.id.toString()}`,
      )
      return NextResponse.json({ ok: true, action: 'skipped_unvalidated' })
    }
  }

  if (run.status === 'error' || run.status === 'sending') {
    logger.warn({ weekISO, runId: run.id, status: run.status }, 'digest.send.unexpected_status')
    return NextResponse.json({ ok: true, action: 'skipped_unexpected_status', status: run.status })
  }

  // ─── Marquer comme envoi en cours ───────────────────────────────────────────
  await payload.update({ collection: 'digest-runs', id: run.id, data: { status: 'sending' } })

  const startMs = Date.now()

  try {
    // ─── Destinataires ──────────────────────────────────────────────────────
    const allRecipients = await getDigestRecipients(payload)
    const blockedEmails = await getBlockedEmails(payload)
    const recipients = allRecipients.filter(
      (r) => r.email && !blockedEmails.has(r.email.toLowerCase()),
    )

    await payload.update({
      collection: 'digest-runs',
      id: run.id,
      data: { recipientsCount: recipients.length },
    })

    logger.info({ runId: run.id, weekISO, recipientsCount: recipients.length }, 'digest.send.start')

    const snapshot = run.previewSnapshot as unknown as DigestSnapshot

    // ─── Fan-out ────────────────────────────────────────────────────────────
    const batchResult = await sendDigestBatch(payload, run.id, weekISO, recipients, snapshot)

    const durationMs = Date.now() - startMs
    const { successCount, errorCount, errorSummary } = batchResult

    logger.info(
      {
        runId: run.id,
        weekISO,
        total: recipients.length,
        success: successCount,
        failed: errorCount,
        durationMs,
      },
      'digest.send.done',
    )

    // ─── État final ─────────────────────────────────────────────────────────
    const errorRate = recipients.length > 0 ? errorCount / recipients.length : 0
    const finalStatus = errorRate > ERROR_THRESHOLD ? 'error' : 'sent'

    const errorSummaryTop10 = Object.entries(errorSummary)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .reduce<Record<string, number>>((acc, [k, v]) => {
        acc[k] = v
        return acc
      }, {})

    await payload.update({
      collection: 'digest-runs',
      id: run.id,
      data: {
        status: finalStatus,
        sentAt: new Date().toISOString(),
        successCount,
        errorCount,
        errorSummary: errorSummaryTop10,
      },
    })

    // ─── Notification super-admins ───────────────────────────────────────────
    if (finalStatus === 'error') {
      logger.error(
        {
          runId: run.id,
          weekISO,
          errorRate: errorRate.toFixed(3),
          errorCount,
          recipientsCount: recipients.length,
        },
        'digest.send.error',
      )
      await notifySuperAdmins(
        payload,
        `Digest ERREUR : ${successCount.toString()}/${recipients.length.toString()} (${Math.round(errorRate * 100).toString()}% échec)`,
        `/admin/collections/digest-runs/${run.id.toString()}`,
      )
    } else {
      await notifySuperAdmins(
        payload,
        `Digest envoyé : ${successCount.toString()}/${recipients.length.toString()}`,
        `/admin/collections/digest-runs/${run.id.toString()}`,
      )
    }

    // ─── Plausible server event ──────────────────────────────────────────────
    await trackDigestSentEvent(weekISO, recipients.length, successCount)

    return NextResponse.json({
      ok: true,
      action: finalStatus,
      weekISO,
      runId: run.id,
      successCount,
      errorCount,
      recipientsCount: recipients.length,
    })
  } catch (err) {
    const durationMs = Date.now() - startMs
    logger.error({ err, runId: run.id, weekISO, durationMs }, 'digest.send.error')
    try {
      await payload.update({ collection: 'digest-runs', id: run.id, data: { status: 'error' } })
    } catch {
      // best-effort
    }
    return NextResponse.json(
      {
        error: "Erreur lors de l'envoi du digest",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    )
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

async function getBlockedEmails(
  payload: Parameters<typeof getDigestRecipients>[0],
): Promise<Set<string>> {
  const { docs } = await payload.find({
    collection: 'newsletter-subscribers',
    where: { status: { in: ['bounced', 'unsubscribed'] } },
    limit: 10_000,
    select: { email: true },
    depth: 0,
  })
  const blocked = new Set<string>()
  for (const doc of docs) {
    const email = (doc as { email?: string }).email
    if (email) blocked.add(email.toLowerCase())
  }
  return blocked
}

async function notifySuperAdmins(
  payload: { find(args: Record<string, unknown>): Promise<{ docs: unknown[] }> } & Parameters<
    typeof createNotification
  >[0],
  title: string,
  url: string,
): Promise<void> {
  const { docs } = await payload.find({
    collection: 'utilisateurs',
    where: { and: [{ role: { equals: 'super-admin' } }, { archived: { not_equals: true } }] },
    limit: 20,
    depth: 0,
    select: { id: true },
  })
  await Promise.allSettled(
    docs.map((u) =>
      createNotification(payload, {
        userId: (u as Utilisateur).id,
        type: 'systeme',
        title,
        url,
      }),
    ),
  )
}

async function trackDigestSentEvent(
  weekISO: string,
  recipientsCount: number,
  successCount: number,
): Promise<void> {
  try {
    const { getEnv } = await import('@/lib/env')
    const env = getEnv()
    const domain = env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN
    const apiHost = env.NEXT_PUBLIC_PLAUSIBLE_API_HOST
    if (!domain) return

    await fetch(`${apiHost}/api/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'cron/newsletter-send' },
      body: JSON.stringify({
        name: 'Digest Sent',
        url: 'https://app/cron/newsletter-send',
        domain,
        props: {
          weekISO,
          recipientsCount,
          successRate: recipientsCount > 0 ? Math.round((successCount / recipientsCount) * 100) : 0,
        },
      }),
    })
  } catch {
    // Non-bloquant
  }
}
