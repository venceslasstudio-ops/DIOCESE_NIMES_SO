import type { IntentionsPriere } from '@/payload-types'
import type { DispatchEvent, NotificationIntent, WithNotifDispatch } from '../dispatcher-types'

export function detect(event: DispatchEvent): NotificationIntent | null {
  if (event.collection !== 'intentions-priere') return null
  if (event.operation !== 'update') return null

  const doc = event.doc as IntentionsPriere & WithNotifDispatch
  const prev = event.previousDoc as (IntentionsPriere & WithNotifDispatch) | undefined

  // Transition vers approuvée
  if (doc.statut !== 'approved') return null
  if (prev?.statut === 'approved') return null
  if (doc.notifDispatchedAt) return null

  // IntentionsPriere n'a pas de champ paroisse → pas de ciblage par paroisse possible
  // TODO: ajouter un champ paroisse sur IntentionsPriere pour un ciblage fin
  return null
}
