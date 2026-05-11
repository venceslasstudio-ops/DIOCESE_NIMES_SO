import 'server-only'

import type { BasePayload } from 'payload'

import { logger } from '@/lib/logger'
import { shouldNotify } from './should-notify'
import { resolveRecipients } from './resolve-recipients'
import { upsertOrIncrementNotification } from './create-notification'
import { addToDigestQueue } from './digest-queue'
import { enqueueNotification } from './notification-queue'
import { ALL_PRODUCERS } from './producers/index'
import type { DispatchEvent, NotificationIntent } from './dispatcher-types'
import type { NotificationType } from './notif-prefs-schema'

const NOTIF_TYPE_TO_PREFS: Record<string, NotificationType | undefined> = {
  annonce: 'annonces',
  homelie: 'homelies',
  evenement: 'evenements',
  mission: 'missions',
  intention: 'intentions',
  commentaire: 'commentaires',
  message: 'messages',
  'vie-paroisse': 'vieParoisse',
}

/**
 * Dispatcher central des notifications.
 * Appelé en fire-and-forget depuis les hooks afterChange Payload.
 *
 * Flux :
 *   1. Détecte l'intent via les producteurs.
 *   2. Résout les destinataires.
 *   3. Pour chaque user : vérifie les préférences (shouldNotify).
 *   4. Crée les notifs in-app (upsertOrIncrement) + batch push + queue digest.
 *   5. Marque notifDispatchedAt sur le doc source (idempotence).
 */
export async function dispatch(payload: BasePayload, event: DispatchEvent): Promise<void> {
  const start = Date.now()

  logger.info(
    {
      op: 'notification.dispatch.start',
      collection: event.collection,
      operation: event.operation,
      docId: (event.doc as Record<string, unknown> | null)?.id,
      triggeredBy: event.triggeredBy,
    },
    'notification.dispatch.start',
  )

  let intent: NotificationIntent | null = null
  for (const producer of ALL_PRODUCERS) {
    try {
      intent = producer(event)
      if (intent) break
    } catch (err) {
      logger.error({ op: 'notification.dispatch.error', err }, 'Erreur producteur ignorée')
    }
  }

  if (!intent) {
    logger.info(
      { op: 'notification.dispatch.no_intent', collection: event.collection },
      'Aucun intent produit',
    )
    return
  }

  logger.info(
    {
      op: 'notification.dispatch.intent',
      type: intent.type,
      paroisseSlug: intent.paroisseSlug,
      channels: intent.channels,
    },
    'notification.dispatch.intent',
  )

  // Résolution des destinataires (tous, pas seulement push)
  const resolveTarget =
    intent.targets.kind === 'paroisse-followers'
      ? {
          paroisseSlugs: intent.targets.paroisseSlugs,
          notifType: intent.targets.notifPrefKey,
          includeUsersWithoutPush: true,
        }
      : {
          userIds: intent.targets.userIds,
          notifType: intent.targets.notifPrefKey,
          includeUsersWithoutPush: true,
        }

  let recipients
  try {
    recipients = await resolveRecipients(payload, resolveTarget)
  } catch (err) {
    logger.error({ op: 'notification.dispatch.error', err }, 'Erreur resolveRecipients')
    return
  }

  const prefKey = NOTIF_TYPE_TO_PREFS[intent.type]
  const now = new Date()

  const pushRecipients: typeof recipients = []
  const inAppRecipients: typeof recipients = []
  const digestRecipients: typeof recipients = []

  for (const user of recipients) {
    const paroisseSlug = intent.paroisseSlug

    if (intent.channels.push) {
      const canPush = prefKey
        ? shouldNotify(
            { id: user.id, notifPrefs: user.notifPrefs, archived: false } as Parameters<
              typeof shouldNotify
            >[0],
            { type: prefKey, channel: 'push', paroisseSlug, at: now },
          )
        : false
      if (canPush && user.pushSubscription) {
        pushRecipients.push(user)
      }
    }

    if (intent.channels.inApp) {
      const canInApp = prefKey
        ? shouldNotify(
            { id: user.id, notifPrefs: user.notifPrefs, archived: false } as Parameters<
              typeof shouldNotify
            >[0],
            { type: prefKey, channel: 'inApp', paroisseSlug, at: now },
          )
        : true // types systeme/moderation → toujours in-app
      if (canInApp) {
        inAppRecipients.push(user)
      }
    }

    if (intent.channels.emailDigest && user.emailDigestOptIn) {
      const canEmail = prefKey
        ? shouldNotify(
            { id: user.id, notifPrefs: user.notifPrefs, archived: false } as Parameters<
              typeof shouldNotify
            >[0],
            { type: prefKey, channel: 'email', paroisseSlug, at: now },
          )
        : false
      if (canEmail) {
        digestRecipients.push(user)
      }
    }
  }

  logger.info(
    {
      op: 'notification.dispatch.recipients',
      count: recipients.length,
      pushCount: pushRecipients.length,
      inAppCount: inAppRecipients.length,
      emailCount: digestRecipients.length,
    },
    'notification.dispatch.recipients',
  )

  // In-app (upsertOrIncrement — groupage v1)
  await Promise.allSettled(
    inAppRecipients.map((user) =>
      upsertOrIncrementNotification(payload, {
        userId: user.id,
        type: intent.type,
        title: intent.title,
        body: intent.body,
        url: intent.url,
        imageUrl: intent.imageUrl,
        groupKey: intent.groupKey,
        meta: intent.meta,
      }).catch((err: unknown) => {
        logger.error({ err, userId: user.id }, 'Erreur upsertOrIncrement')
      }),
    ),
  )

  // Push (1 seul appel avec la liste des paroisses)
  if (pushRecipients.length > 0 && intent.targets.kind === 'paroisse-followers') {
    const paroisseSlugsList = intent.targets.paroisseSlugs
    void enqueueNotification({
      type: intent.type as Parameters<typeof enqueueNotification>[0]['type'],
      title: intent.title,
      body: intent.body ?? '',
      url: intent.url,
      imageUrl: intent.imageUrl,
      targetParoisses: paroisseSlugsList,
      targetNotifPref: prefKey,
    }).catch((err: unknown) => {
      logger.error({ err }, 'Erreur enqueueNotification push')
    })
  } else if (pushRecipients.length > 0 && intent.targets.kind === 'specific-users') {
    // Pour des users spécifiques, on appelle l'endpoint avec les userIds explicites
    void enqueueNotification({
      type: intent.type as Parameters<typeof enqueueNotification>[0]['type'],
      title: intent.title,
      body: intent.body ?? '',
      url: intent.url,
      imageUrl: intent.imageUrl,
      data: { userIds: pushRecipients.map((u) => u.id) },
    }).catch((err: unknown) => {
      logger.error({ err }, 'Erreur enqueueNotification push (specific-users)')
    })
  }

  // Digest email
  if (digestRecipients.length > 0) {
    await Promise.allSettled(
      digestRecipients.map((user) =>
        // eslint-disable-next-line @typescript-eslint/no-deprecated
        addToDigestQueue({
          userId: user.id,
          paroisseSlug: intent.paroisseSlug ?? 'all',
          intent: intent,
        }).catch((err: unknown) => {
          logger.error({ err, userId: user.id }, 'Erreur addToDigestQueue')
        }),
      ),
    )
  }

  // Marquer notifDispatchedAt pour idempotence
  const docId = (event.doc as Record<string, unknown>).id as number | undefined
  if (docId && event.collection !== 'commentaires' && event.collection !== 'messages-prive') {
    try {
      await (payload as unknown as { update: (args: unknown) => Promise<unknown> }).update({
        collection: event.collection,
        id: docId,
        data: { notifDispatchedAt: new Date().toISOString() },
        context: { skipNotificationHook: true },
      })
    } catch (err) {
      logger.warn(
        { err, collection: event.collection, docId },
        'Impossible de marquer notifDispatchedAt',
      )
    }
  }

  logger.info(
    {
      op: 'notification.dispatch.done',
      durationMs: Date.now() - start,
      collection: event.collection,
    },
    'notification.dispatch.done',
  )
}
