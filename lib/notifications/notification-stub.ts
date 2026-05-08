/**
 * STUB — Notification handler pour les annonces et la vie paroissiale publiées.
 * L'implémentation réelle est dans Epic 5 (stories 5.1-5.8).
 * Ne pas modifier les signatures de fonction sans mettre à jour Epic 5.
 */

import { logger } from '@/lib/logger'
import type { Annonce, VieParoisse } from './pending-payload-types'

// TODO Epic 5 (story 5.1-5.2): appeler /api/push/send + créer entry notification_queue
export async function sendAnnonceNotification(annonce: Annonce): Promise<void> {
  const paroisseId = typeof annonce.paroisse === 'number' ? annonce.paroisse : annonce.paroisse.id

  logger.info(
    {
      type: 'annonce_published',
      annonceId: annonce.id,
      titre: annonce.titre,
      paroisse: paroisseId,
      stub_invoked: true,
      stubName: 'sendAnnonceNotification',
      payloadType: 'annonce',
      paroisses: [String(paroisseId)],
      targetCount: 0,
      queued: false,
      reason: 'stub — Epic 5 not implemented',
    },
    '[STUB] sendAnnonceNotification — Epic 5 branchera ici',
  )
  await Promise.resolve()
}

// TODO Epic 5 (story 5.1-5.2): appeler /api/push/send + créer entry notification_queue
export async function sendVieParoisseNotification(item: VieParoisse): Promise<void> {
  const paroisseId = typeof item.paroisse === 'number' ? item.paroisse : item.paroisse.id

  logger.info(
    {
      type: 'vie_paroisse_published',
      itemId: item.id,
      typeEvenement: item.type,
      paroisse: paroisseId,
      stub_invoked: true,
      stubName: 'sendVieParoisseNotification',
      payloadType: 'vie_paroisse',
      paroisses: [String(paroisseId)],
      targetCount: 0,
      queued: false,
      reason: 'stub — Epic 5 not implemented',
    },
    '[STUB] sendVieParoisseNotification — Epic 5',
  )
  await Promise.resolve()
}
