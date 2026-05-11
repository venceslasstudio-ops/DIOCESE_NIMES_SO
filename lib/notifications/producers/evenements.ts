import type { Evenement } from '@/payload-types'
import type { DispatchEvent, NotificationIntent, WithNotifDispatch } from '../dispatcher-types'

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000

export function detect(event: DispatchEvent): NotificationIntent | null {
  if (event.collection !== 'evenements') return null
  if (event.operation !== 'update') return null

  const doc = event.doc as Evenement & WithNotifDispatch
  const prev = event.previousDoc as (Evenement & WithNotifDispatch) | undefined

  if (doc.statut !== 'published') return null
  if (prev?.statut === 'published') return null
  if (doc.notifDispatchedAt) return null

  const paroisseSlugs = (doc.paroisses ?? [])
    .map((p) => (typeof p === 'object' && p !== null ? (p as { slug: string }).slug : null))
    .filter((s): s is string => Boolean(s))

  if (paroisseSlugs.length === 0) return null

  const paroisseSlug = paroisseSlugs[0]

  // Digest uniquement si événement dans < 14 jours
  const dateDebut = new Date(doc.dateDebut)
  const emailDigest = dateDebut.getTime() - Date.now() <= FOURTEEN_DAYS_MS

  return {
    type: 'evenement',
    title: '📅 Nouvel événement',
    body: doc.titre,
    url: `/communaute/calendrier`,
    paroisseSlug,
    channels: { push: true, inApp: true, emailDigest },
    targets: {
      kind: 'paroisse-followers',
      paroisseSlugs,
      notifPrefKey: 'evenements',
    },
    groupKey: `evenement-${paroisseSlug}`,
    meta: { evenementId: doc.id, paroisseSlug },
  }
}
