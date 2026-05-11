import 'server-only'

import { createElement } from 'react'
import { render } from '@react-email/render'

import DigestWeekEmail from '@/emails/digest-week'
import { sendEmail } from '@/lib/email/resend'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { filterSnapshotForRecipient, absoluteUnsubscribeUrl } from './render-digest'
import { makeValidationUrl } from './digest-validation-token'
import type { DigestRecipient, DigestSnapshot } from './digest-types'

export interface PilotSendResult {
  email: string
  ok: boolean
  error?: string
}

export async function sendDigestPilot(
  runId: number,
  snapshot: DigestSnapshot,
  recipients: DigestRecipient[],
): Promise<PilotSendResult[]> {
  if (getEnv().DISABLE_PILOT_SEND === 'true') {
    logger.info({ runId, recipientsCount: recipients.length }, 'digest.pilot.send_disabled')
    return recipients.map((r) => ({ email: r.email ?? '', ok: true }))
  }

  const base = getEnv().SITE_URL ?? getEnv().NEXT_PUBLIC_SITE_URL
  const results: PilotSendResult[] = []

  for (const recipient of recipients) {
    const email = recipient.email
    if (!email) {
      logger.warn({ runId, recipientId: recipient.id }, 'digest.pilot.skip_no_email')
      continue
    }

    // Extra recipients (from digestPilotEmails) have negative synthetic IDs and are not
    // stored in pilotRecipientIds, so their tokens can never be verified. Send read-only pilot.
    const validateUrl =
      recipient.id > 0 ? makeValidationUrl(base, runId, recipient.id, 'validate') : undefined
    const cancelUrl =
      recipient.id > 0 ? makeValidationUrl(base, runId, recipient.id, 'cancel') : undefined
    const filtered = filterSnapshotForRecipient(snapshot, recipient.followedParoisseSlugs)
    const element = createElement(DigestWeekEmail, {
      snapshot: filtered,
      recipient,
      pilotMode: true,
      validateUrl,
      cancelUrl,
    })

    try {
      const html = await render(element)
      const subject = `[PILOTE] 🕊️ Digest hebdomadaire à valider — ${snapshot.weekISO}`
      const unsubUrl = absoluteUnsubscribeUrl(recipient, snapshot.weekISO)
      await sendEmail({
        to: email,
        subject,
        html,
        headers: {
          'List-Unsubscribe': `<mailto:unsubscribe@nimes-sud.catholique.fr?subject=unsubscribe>, <${unsubUrl}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      })
      results.push({ email, ok: true })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      logger.error({ runId, recipientId: recipient.id, err: message }, 'digest.pilot.send_error')
      results.push({ email, ok: false, error: message })
    }
  }

  const successCount = results.filter((r) => r.ok).length
  logger.info({ runId, recipientsCount: recipients.length, successCount }, 'digest.pilot.sent')
  return results
}
