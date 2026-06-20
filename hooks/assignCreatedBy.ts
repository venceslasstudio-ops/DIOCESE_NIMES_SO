import type { CollectionBeforeChangeHook } from 'payload'

/**
 * beforeChange — trace l'auteur à la création (`createdBy`) pour les
 * collections sans champ `auteur` métier (evenements, vie-paroisse).
 * Alimente les compteurs personnels du dashboard contributeur et le
 * filtre « mes contenus » de /c/contenu. Sans user (cron, seed) : null.
 */
export const assignCreatedBy: CollectionBeforeChangeHook = ({ data, req, operation }) => {
  if (operation !== 'create') return data
  if (data.createdBy || !req.user) return data
  return { ...data, createdBy: req.user.id }
}
