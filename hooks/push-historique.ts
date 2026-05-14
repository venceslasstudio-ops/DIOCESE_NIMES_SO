import type { GlobalBeforeChangeHook } from 'payload'

/**
 * beforeChange hook : append-only historique.
 * Quand la version change, pousse l'état précédent du document
 * dans le tableau `historique` (version, entreeEnVigueur, contenu,
 * publieParId, publieAt).
 * Empêche la suppression d'entrées existantes en repartant toujours
 * de l'historique originalDoc.
 */
export const pushHistorique = (_slug: string): GlobalBeforeChangeHook => {
  return ({ data, originalDoc }): Record<string, unknown> => {
    const d = data as Record<string, unknown>
    if (!originalDoc) {
      return d
    }

    const orig = originalDoc as Record<string, unknown>

    const oldVersion = orig.version as string | undefined
    const newVersion = d.version as string | undefined

    if (!oldVersion || !newVersion || oldVersion === newVersion) {
      return d
    }

    // Repart de l'historique existant (append-only)
    const existingHistory = (orig.historique as Record<string, unknown>[] | undefined) ?? []

    const newEntry: Record<string, unknown> = {
      version: oldVersion,
      entreeEnVigueur: orig.entreeEnVigueur,
      contenu: orig.contenu,
      publieParId: orig.dernierePublicationParId,
      publieAt: new Date().toISOString(),
    }

    d.historique = [...existingHistory, newEntry]

    return d
  }
}
