/**
 * Point d'entrée unique du module notifications.
 */

// Story 5.8 — dispatcher central
export { dispatch } from './dispatcher'
export type { DispatchEvent, NotificationIntent } from './dispatcher-types'

// File push stub (Epic 5 story 5.2)
export { enqueueNotification } from './notification-queue'
export type { NotificationPayload } from './notification-queue'

// File digest (story 5.5 / 5.8)
// eslint-disable-next-line @typescript-eslint/no-deprecated
export { addToDigestQueue } from './digest-queue'
export type { DigestQueueInput } from './digest-queue'
export { composeDigest, currentWeekISO } from './compose-digest'
export { getDigestRecipients } from './digest-recipients'
export {
  absoluteUnsubscribeUrl,
  filterSnapshotForRecipient,
  makeUnsubscribeToken,
  renderDigest,
  verifyUnsubscribeToken,
} from './render-digest'
export type { DigestRecipient, DigestRenderOutput, DigestSnapshot } from './digest-types'

// Types
export type { Notification } from '@/payload-types'

// Story 5.3 / 5.8 — création de notifications in-app + groupage
export { createNotification, upsertOrIncrementNotification } from './create-notification'
export type { CreateNotificationInput } from './create-notification'
export {
  cleanupOldNotifications,
  countUnreadNotifications,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './queries'
export type { NotificationCursor, NotificationFilter } from './queries'
