import type { DispatchEvent, NotificationIntent } from '../dispatcher-types'

/**
 * Producteur pour les commentaires.
 * NOTE: la collection Commentaires n'est pas encore dans Payload — ce producteur
 * est prêt mais retourne null jusqu'à ce que la collection existe.
 * Le doc doit avoir : { auteurId, parentType, parentId, parentAuteurId, texte }
 */
interface CommentaireDoc {
  id: number
  auteurId?: number | null
  parentType?: 'annonce' | 'homelie' | null
  parentId?: number | null
  parentAuteurId?: number | null
  texte?: string | null
  notifDispatchedAt?: string | null
}

export function detect(event: DispatchEvent): NotificationIntent | null {
  if (event.collection !== 'commentaires') return null
  if (event.operation !== 'create') return null

  const doc = event.doc as CommentaireDoc
  if (doc.notifDispatchedAt) return null

  const parentAuteurId = doc.parentAuteurId
  if (!parentAuteurId) return null

  // Ne pas notifier l'auteur de son propre commentaire
  if (doc.auteurId === parentAuteurId) return null

  const url =
    doc.parentType === 'homelie'
      ? `/prier/homelies`
      : `/communaute/annonces`

  return {
    type: 'commentaire',
    title: '💬 Nouveau commentaire',
    body: doc.texte?.slice(0, 100) ?? '',
    url,
    channels: { push: false, inApp: true, emailDigest: false },
    targets: {
      kind: 'specific-users',
      userIds: [parentAuteurId],
      notifPrefKey: 'commentaires',
    },
    groupKey: `commentaire-${doc.parentType ?? 'unknown'}-${String(doc.parentId ?? 'x')}`,
    meta: { commentaireId: doc.id, parentType: doc.parentType, parentId: doc.parentId },
  }
}
