/**
 * File de digest email hebdomadaire.
 *
 * ADR (story 5.8) : le digest story 5.5 lit directement les collections sur la fenêtre 7j.
 * Cette fonction est donc un no-op : elle sert de point d'extension pour une queue persistante
 * future (ex: Cloudflare Queue) si le volume le justifie.
 *
 * Signature élargie en story 5.8 pour accepter n'importe quel NotificationIntent.
 */

import { logger } from '@/lib/logger'
import type { NotificationIntent } from './dispatcher-types'

export interface DigestQueueInput {
  userId: number
  paroisseSlug: string
  intent: NotificationIntent
}

/**
 * @deprecated backward-compat uniquement — la composition digest lit les collections directement.
 */
export async function addToDigestQueue(input: DigestQueueInput): Promise<void> {
  logger.debug(
    {
      op: 'digest.queue.noop',
      userId: input.userId,
      paroisseSlug: input.paroisseSlug,
      intentType: input.intent.type,
    },
    'addToDigestQueue: no-op (digest consommateur direct)',
  )
  await Promise.resolve()
}
