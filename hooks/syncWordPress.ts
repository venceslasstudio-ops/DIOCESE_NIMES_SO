import { logger } from '../lib/logger'
import type { Evenement } from '../payload-types'

/**
 * Stub pour la synchronisation WordPress qui sera implémentée dans la story Epic 8.
 * Pour l'instant, on se contente de logger l'événement.
 */
export async function syncWordPress(doc: Evenement): Promise<void> {
  logger.info(
    { docId: doc.id, titre: doc.titre },
    'Stub: syncWordPress appelé (à implémenter dans Epic 8)',
  )
  return Promise.resolve()
}
