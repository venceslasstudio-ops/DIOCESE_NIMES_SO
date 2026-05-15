import 'server-only'

import type { BasePayload } from 'payload'

import { getEnv } from '@/lib/env'
import { getResendClient } from '@/lib/email/resend'
import { logger } from '@/lib/logger'
import { filterSnapshotForRecipient } from './render-digest'
import { renderDigest } from './render-digest'
import type { DigestRecipient, DigestSnapshot } from './digest-types'

export interface BatchSendResult {
  successCount: number
  errorCount: number
  /** Top error reasons → occurrence count */
  errorSummary: Record<string, number>
  deliveries: { userId: number; messageId: string }[]
}

const RETRY_DELAYS_MS = [2_000, 8_000, 30_000]

interface ResendSendArgs {
  from: string
  to: string
  subject: string
  html: string
  text: string
  headers: Record<string, string>
  tags: { name: string; value: string }[]
}

async function sendOneWithRetry(
  resend: ReturnType<typeof getResendClient>,
  args: ResendSendArgs,
): Promise<string> {
  let lastError: Error | undefined

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      const { data, error } = await Promise.race([
        resend.emails.send(args),
        new Promise<never>((_, reject) => {
          setTimeout(() => {
            reject(new Error('resend_timeout'))
          }, 15_000)
        }),
      ])

      if (error) {
        const statusCode = (error as { statusCode?: number }).statusCode
        // 4xx (sauf 429) → no retry
        if (statusCode && statusCode >= 400 && statusCode < 500 && statusCode !== 429) {
          const err = Object.assign(new Error(`Resend ${String(statusCode)}: ${error.message}`), {
            noRetry: true,
          })
          throw err
        }
        throw new Error(`Resend ${String(statusCode ?? 'err')}: ${error.message}`)
      }

      return data.id
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))
      if ((lastError as { noRetry?: boolean }).noRetry) throw lastError
      if (attempt < RETRY_DELAYS_MS.length) {
        await new Promise<void>((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]))
      }
    }
  }

  throw lastError ?? new Error('sendOneWithRetry: unknown error')
}

export async function sendDigestBatch(
  payload: BasePayload,
  runId: number,
  weekISO: string,
  recipients: DigestRecipient[],
  snapshot: DigestSnapshot,
): Promise<BatchSendResult> {
  const env = getEnv()
  const batchSize = env.RESEND_BATCH_SIZE
  const batchPauseMs = env.RESEND_BATCH_PAUSE_MS
  const resend = getResendClient()
  const base = (env.SITE_URL ?? env.NEXT_PUBLIC_SITE_URL).replace(/\/$/, '')

  const result: BatchSendResult = {
    successCount: 0,
    errorCount: 0,
    errorSummary: {},
    deliveries: [],
  }

  const batches: DigestRecipient[][] = []
  for (let i = 0; i < recipients.length; i += batchSize) {
    batches.push(recipients.slice(i, i + batchSize))
  }

  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    if (batchIndex > 0) {
      await new Promise<void>((r) => setTimeout(r, batchPauseMs))
    }

    const batch = batches[batchIndex]
    if (!batch) continue
    const settled = await Promise.allSettled(
      batch.map(async (recipient) => {
        const email = recipient.email
        if (!email) {
          logger.warn({ recipientId: recipient.id, runId }, 'digest.send.skip_no_email')
          return null
        }

        // Skip if personalized snapshot is empty for this recipient
        const filtered = filterSnapshotForRecipient(snapshot, recipient.followedParoisseSlugs)
        if (filtered.isEmpty) {
          logger.info({ recipientId: recipient.id, runId }, 'digest.send.skip_empty')
          return null
        }

        const rendered = await renderDigest(snapshot, recipient)

        const unsubUrl = `${base}/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}`

        const messageId = await sendOneWithRetry(resend, {
          from: env.RESEND_FROM_EMAIL,
          to: email,
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
          headers: {
            'List-Unsubscribe': `<${unsubUrl}>`,
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          },
          tags: [
            { name: 'campaign', value: 'digest-week' },
            { name: 'weekISO', value: weekISO },
          ],
        })

        await payload.create({
          collection: 'digest-deliveries',
          data: {
            run: runId,
            user: recipient.id,
            messageId,
            status: 'sent' as const,
            sentAt: new Date().toISOString(),
          },
        })

        return { userId: recipient.id, messageId }
      }),
    )

    let batchSuccess = 0
    let batchFailed = 0

    for (const item of settled) {
      if (item.status === 'fulfilled') {
        if (item.value !== null) {
          batchSuccess++
          result.successCount++
          result.deliveries.push(item.value)
        }
      } else {
        batchFailed++
        result.errorCount++
        const reason =
          item.reason instanceof Error
            ? item.reason.message.slice(0, 100)
            : String(item.reason).slice(0, 100)
        result.errorSummary[reason] = (result.errorSummary[reason] ?? 0) + 1
      }
    }

    logger.info(
      { runId, batchIndex, batchTotal: batches.length, success: batchSuccess, failed: batchFailed },
      'digest.send.batch.done',
    )
  }

  return result
}
