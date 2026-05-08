/**
 * STUB — File de digest email hebdomadaire.
 * L'implémentation réelle est dans Epic 5 (story 5.5 — email-digest-weekly-resend-validation).
 * Ne pas modifier les signatures de fonction sans mettre à jour Epic 5.
 */

import { logger } from '@/lib/logger'
import type { Annonce } from './pending-payload-types'

// TODO Epic 5 (story 5.5): brancher sur Resend digest + table digest_queue
export async function addToDigestQueue(annonce: Annonce): Promise<void> {
  const paroisseId = typeof annonce.paroisse === 'number' ? annonce.paroisse : annonce.paroisse.id

  logger.info(
    {
      stub_invoked: true,
      stubName: 'addToDigestQueue',
      payloadType: 'annonce',
      paroisses: [String(paroisseId)],
      targetCount: 0,
    },
    '[STUB] addToDigestQueue — Epic 5 branchera ici',
  )
  // { queued: false, reason: 'stub — Epic 5 not implemented' }
  await Promise.resolve()
}
