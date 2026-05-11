import type { DispatchEvent, NotificationIntent } from '../dispatcher-types'

/**
 * Producteur pour les messages privés.
 * NOTE: la collection MessagesPrives n'est pas encore dans Payload — ce producteur
 * est prêt mais retourne null jusqu'à ce que la collection existe.
 * Le doc doit avoir : { expediteurId, destinataireId, contenu, threadId }
 */
interface MessagePriveDoc {
  id: number
  expediteurId?: number | null
  destinataireId?: number | null
  contenu?: string | null
  threadId?: string | null
  notifDispatchedAt?: string | null
}

export function detect(event: DispatchEvent): NotificationIntent | null {
  if (event.collection !== 'messages-prive') return null
  if (event.operation !== 'create') return null

  const doc = event.doc as MessagePriveDoc
  if (doc.notifDispatchedAt) return null

  const destinataireId = doc.destinataireId
  if (!destinataireId) return null

  return {
    type: 'message',
    title: '✉️ Nouveau message',
    body: doc.contenu?.slice(0, 100) ?? '',
    url: `/messages`,
    channels: { push: true, inApp: true, emailDigest: false },
    targets: {
      kind: 'specific-users',
      userIds: [destinataireId],
      notifPrefKey: 'messages',
    },
    groupKey: `message-thread-${doc.threadId ?? String(doc.id)}`,
    meta: { messageId: doc.id, threadId: doc.threadId },
  }
}
