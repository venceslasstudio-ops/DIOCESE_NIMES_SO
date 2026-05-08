/**
 * STUB — File de notification push/web.
 * L'implémentation réelle est dans Epic 5 (story 5.2 — web-push-send-retry-cleanup).
 * Ne pas modifier les signatures de fonction sans mettre à jour Epic 5.
 */

import { logger } from '@/lib/logger'

// TODO Epic 5 (story 5.1): étendre avec des champs push-spécifiques (TTL, priority, etc.)
export interface NotificationPayload {
  type: 'annonce' | 'vie_paroisse' | 'homélie' | 'homelie' | 'événement' // extensible Epic 5
  targetParoisses: string[] // slugs des paroisses destinataires
  title: string
  body: string
  url: string
  annonceId?: string
  imageUrl?: string
}

// TODO Epic 5 (story 5.2): brancher sur /api/push/send + persistance notification_queue table
export async function enqueueNotification(payload: NotificationPayload): Promise<void> {
  logger.info(
    {
      stub_invoked: true,
      stubName: 'enqueueNotification',
      payloadType: payload.type,
      paroisses: payload.targetParoisses,
      targetCount: payload.targetParoisses.length,
    },
    '[STUB] enqueueNotification — Epic 5 branchera ici',
  )
  // { queued: false, reason: 'stub — Epic 5 not implemented' }
  await Promise.resolve()
}
