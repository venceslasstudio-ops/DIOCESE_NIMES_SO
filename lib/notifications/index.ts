/**
 * Point d'entrée unique du module notifications.
 * Toutes les fonctions et types de notification sont ré-exportés ici.
 *
 * Extensions attendues par Epic 5 :
 *   - story 5.1 : push-sender.ts (subscribe + store subscriptions)
 *   - story 5.2 : push-sender.ts (send + retry + cleanup)
 *   - story 5.5 : email-digest.ts (Resend weekly digest)
 *   - story 5.8 : payload-after-change-notification-queue.ts (queue consumer)
 *
 * Quand les stories 2.2 et 2.10 seront implémentées, mettre à jour les types :
 *   export type { Annonce, VieParoisse } from '@/payload-types'
 */

// Stubs notification (Epic 5 remplacera par l'implémentation réelle)
export { sendAnnonceNotification, sendVieParoisseNotification } from './notification-stub'

// File push stub (Epic 5 story 5.2)
export { enqueueNotification } from './notification-queue'
export type { NotificationPayload } from './notification-queue'

// File digest stub (Epic 5 story 5.5)
export { addToDigestQueue } from './digest-queue'

// Types forward-compatibles (seront remplacés par payload-types.ts stories 2.2/2.10)
export type { Annonce, VieParoisse } from './pending-payload-types'
