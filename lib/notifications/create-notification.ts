import 'server-only'

import type { BasePayload } from 'payload'

import { logger } from '@/lib/logger'
import type { Notification } from '@/payload-types'
import { shouldNotify } from './should-notify'
import type { NotificationType as PrefsNotificationType } from './notif-prefs-schema'

type NotificationType = Notification['type']

/** Map Notification.type (singular French) → NotifPrefs NotificationType (plural English) */
const NOTIF_TYPE_TO_PREFS_TYPE: Record<NotificationType, PrefsNotificationType | null> = {
  annonce: 'annonces',
  homelie: 'homelies',
  evenement: 'evenements',
  mission: 'missions',
  intention: 'intentions',
  commentaire: 'commentaires',
  message: 'messages',
  'vie-paroisse': 'vieParoisse',
  moderation: null,
  systeme: null,
}

const MAX_TITLE_LENGTH = 80
const MAX_BODY_LENGTH = 200

export interface CreateNotificationInput {
  userId: number
  type: NotificationType
  title: string
  body?: string
  url: string
  imageUrl?: string
  groupKey?: string
  meta?: Record<string, unknown>
  deliveredVia?: { push?: boolean; email?: boolean }
}

interface NotificationCreateArgs {
  collection: 'notifications'
  data: {
    user: number
    type: NotificationType
    title: string
    body?: string
    url: string
    imageUrl?: string
    read: false
    groupKey: string
    meta?: Record<string, unknown>
    deliveredVia?: { push?: boolean; email?: boolean }
  }
  context: { systemCreate: true }
}

interface NotificationCreatePayload {
  create(args: NotificationCreateArgs): Promise<Notification>
}

function truncate(str: string, max: number): string {
  if (str.length <= max) return str
  return str.slice(0, max - 1) + '…'
}

function computeGroupKey(
  type: NotificationType,
  meta: Record<string, unknown> | undefined,
): string {
  const paroisseSlug = (meta?.paroisseSlug as string | undefined) ?? 'all'
  const refId = (meta?.refId as string | number | undefined) ?? 'new'
  return `${type}-${paroisseSlug}-${String(refId)}`
}

/**
 * Crée une notification in-app via Payload avec access control système.
 *
 * Règles :
 * - title truncaté à 80 car.
 * - body truncaté à 200 car.
 * - url doit commencer par '/'.
 * - groupKey auto-calculé si absent.
 * - req.context.systemCreate = true pour passer l'access control.
 */
export async function createNotification(
  payload: BasePayload,
  input: CreateNotificationInput,
): Promise<Notification | null> {
  if (!input.url.startsWith('/')) {
    throw new Error(`Notification url doit commencer par '/' : ${input.url}`)
  }

  const prefsType = NOTIF_TYPE_TO_PREFS_TYPE[input.type]
  if (prefsType) {
    const { docs } = await payload.find({
      collection: 'utilisateurs',
      where: { id: { equals: input.userId } },
      limit: 1,
      depth: 0,
    })
    const user = docs[0]
    if (user) {
      const paroisseSlug = input.meta?.paroisseSlug as string | undefined
      const canNotify = shouldNotify(user, {
        type: prefsType,
        channel: 'inApp',
        paroisseSlug,
        at: new Date(),
      })
      if (!canNotify) {
        logger.info(
          { userId: input.userId, type: input.type, op: 'notification.skipped_inapp' },
          'Notification in-app skipped (user prefs)',
        )
        return null
      }
    }
  }

  const title = truncate(input.title, MAX_TITLE_LENGTH)
  const body = input.body ? truncate(input.body, MAX_BODY_LENGTH) : undefined
  const groupKey = input.groupKey ?? computeGroupKey(input.type, input.meta)

  const payloadWithNotifications = payload as unknown as NotificationCreatePayload
  const doc = await payloadWithNotifications.create({
    collection: 'notifications',
    data: {
      user: input.userId,
      type: input.type,
      title,
      body,
      url: input.url,
      imageUrl: input.imageUrl,
      read: false,
      groupKey,
      meta: input.meta,
      deliveredVia: input.deliveredVia,
    },
    context: { systemCreate: true },
  })

  logger.info(
    { userId: input.userId, type: input.type, groupKey, notificationId: doc.id },
    'notification.created',
  )

  // Invalide le badge cloche caché de l'espace contributeur (best-effort :
  // certains appels arrivent hors contexte requête Next, ex. crons).
  try {
    const { revalidateTag } = await import('next/cache')
    revalidateTag(`c-alerts-${String(input.userId)}`)
  } catch (err) {
    logger.warn({ err, userId: input.userId }, 'notification.revalidate-tag.failed')
  }

  return doc
}

const GROUP_WINDOW_MS = 60 * 60_000 // 60 minutes

/**
 * Groupage v1 (story 5.8) : si une notif non-lue avec le même groupKey existe
 * pour ce user dans les 60 dernières minutes, incrémente meta.groupCount.
 * Sinon crée une nouvelle notif.
 *
 * ADR : pas de buffer KV inter-requête (stateless CF Workers) — mise à jour DB directe.
 */
export async function upsertOrIncrementNotification(
  payload: BasePayload,
  input: CreateNotificationInput,
): Promise<Notification | null> {
  const groupKey = input.groupKey ?? computeGroupKey(input.type, input.meta)

  // Cherche une notif non-lue récente avec le même groupKey
  const { docs: existing } = await (
    payload as unknown as {
      find: (args: unknown) => Promise<{ docs: Notification[] }>
    }
  ).find({
    collection: 'notifications',
    where: {
      and: [
        { user: { equals: input.userId } },
        { groupKey: { equals: groupKey } },
        { read: { equals: false } },
        { createdAt: { greater_than: new Date(Date.now() - GROUP_WINDOW_MS).toISOString() } },
      ],
    },
    limit: 1,
    depth: 0,
  })

  const cur = existing[0]
  if (cur !== undefined) {
    const currentMeta =
      cur.meta && typeof cur.meta === 'object' && !Array.isArray(cur.meta)
        ? (cur.meta as Record<string, unknown>)
        : {}
    const groupCount = ((currentMeta.groupCount as number | undefined) ?? 1) + 1

    await (
      payload as unknown as {
        update: (args: unknown) => Promise<unknown>
      }
    ).update({
      collection: 'notifications',
      id: cur.id,
      data: { meta: { ...currentMeta, groupCount } },
      context: { systemCreate: true },
    })

    logger.info(
      { userId: input.userId, groupKey, notificationId: cur.id, groupCount },
      'notification.grouped',
    )
    return cur
  }

  // Sinon créer normalement
  return createNotification(payload, input)
}
