import type { CollectionAfterChangeHook } from 'payload'
import { logger } from '@/lib/logger'

/**
 * Hook afterChange sur IntentionsPriere.
 * Déclenche la régénération pour la semaine courante uniquement
 * (les top 5 intentions affichées sont récentes).
 */
export const feuilleHookIntentions: CollectionAfterChangeHook = ({ doc }) => {
  try {
    // IntentionsPriere n'a pas de champ paroisse direct — elles sont globales
    // au pôle. On déclenche pour les 5 paroisses.
    const paroisseSlugs = [
      'bethleem',
      'notre-dame-des-enfants',
      'caissargues',
      'saint-pierre',
      'saint-cesaire',
    ]

    void (async () => {
      const { enqueueFeuilleRegeneration, getWeekStartFromDate } =
        await import('@/lib/feuille-paroissiale/enqueue-regeneration')
      const weekStart = getWeekStartFromDate(new Date())

      for (const paroisseSlug of paroisseSlugs) {
        enqueueFeuilleRegeneration({
          paroisseSlug,
          weekStart,
          source: 'intention',
          triggerDocId: String(doc?.id ?? ''),
        })
      }
    })()
  } catch (err) {
    logger.error({ err, docId: doc?.id }, 'feuille.hook.intentions.error')
  }
}
