/**
 * STUB — Envoi de notification push Web.
 * L'implémentation réelle utilisant web-push est dans Epic 5 (story 5.2).
 * Ne pas modifier la signature sans mettre à jour Epic 5.
 */

import { logger } from '@/lib/logger'

export interface PushSubscription {
  endpoint: string
  keys: {
    p256dh: string
    auth: string
  }
}

export interface PushNotificationPayload {
  title: string
  body: string
  icon?: string
  badge?: string
  vibrate?: number[]
  data?: Record<string, unknown>
}

/**
 * STUB — Envoie une notification push à un abonné.
 * Epic 5 (story 5.2) remplacera par l'implémentation web-push réelle.
 */
export async function sendPush(
  subscription: PushSubscription,
  payload: PushNotificationPayload,
): Promise<void> {
  logger.info(
    {
      stub_invoked: true,
      stubName: 'sendPush',
      endpointPrefix: subscription.endpoint.slice(0, 40) + '…',
      title: payload.title,
    },
    '[STUB] sendPush — Epic 5 branchera ici',
  )
  await Promise.resolve()
}
