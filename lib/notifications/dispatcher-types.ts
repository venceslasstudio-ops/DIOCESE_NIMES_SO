import 'server-only'

import type { NotificationType as PrefsNotificationType } from './notif-prefs-schema'
import type { Notification } from '@/payload-types'

/** Slugs de collections supportés par le dispatcher */
export type DispatchCollection =
  | 'annonces'
  | 'homelies'
  | 'evenements'
  | 'missions'
  | 'intentions-priere'
  | 'vie-paroisse'
  | 'commentaires'
  | 'messages-prive'

export interface DispatchEvent {
  collection: DispatchCollection
  operation: 'create' | 'update'
  doc: unknown
  previousDoc?: unknown
  triggeredBy?: number
}

type NotificationType = Notification['type']

export interface NotificationIntent {
  type: NotificationType
  title: string
  body?: string
  url: string
  imageUrl?: string
  paroisseSlug?: string
  channels: { push: boolean; inApp: boolean; emailDigest: boolean }
  targets:
    | { kind: 'paroisse-followers'; paroisseSlugs: string[]; notifPrefKey: PrefsNotificationType }
    | { kind: 'specific-users'; userIds: number[]; notifPrefKey: PrefsNotificationType }
  groupKey: string
  meta?: Record<string, unknown>
}

/** Mixin pour les documents avec idempotence notifDispatchedAt */
export interface WithNotifDispatch {
  notifDispatchedAt?: string | null
}
