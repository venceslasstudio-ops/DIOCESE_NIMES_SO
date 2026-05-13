import type { CollectionAfterChangeHook } from 'payload'
import { logger } from '@/lib/logger'

/**
 * Hook afterChange sur Paroisses.
 * Déclenche la régénération pour la semaine courante ET suivante
 * si les champs horaires/dévotions ont changé.
 */
export const feuilleHookParoisses: CollectionAfterChangeHook = ({ doc, previousDoc }) => {
  try {
    const slug = doc?.slug as string | undefined
    if (!slug) {
      logger.warn({ docId: doc?.id }, 'feuille.hook.paroisses.no_slug')
      return
    }

    const relevantFields = [
      'horairesEte',
      'horairesHiver',
      'horairesActifs',
      'confession',
      'adoration',
      'chapelet',
    ]

    const hasChange = relevantFields.some((field) => {
      const prev = (previousDoc as Record<string, unknown> | undefined)?.[field]
      const curr = (doc as Record<string, unknown>)[field]
      return JSON.stringify(prev) !== JSON.stringify(curr)
    })

    if (!hasChange) {
      return
    }

    void (async () => {
      const { enqueueFeuilleRegeneration, getWeekStartFromDate } =
        await import('@/lib/feuille-paroissiale/enqueue-regeneration')
      const currentWeek = getWeekStartFromDate(new Date())
      const nextWeek = new Date(currentWeek)
      nextWeek.setUTCDate(nextWeek.getUTCDate() + 7)

      enqueueFeuilleRegeneration({
        paroisseSlug: slug,
        weekStart: currentWeek,
        source: 'horaire',
        triggerDocId: String(doc?.id ?? ''),
      })

      enqueueFeuilleRegeneration({
        paroisseSlug: slug,
        weekStart: nextWeek,
        source: 'horaire',
        triggerDocId: String(doc?.id ?? ''),
      })
    })()
  } catch (err) {
    logger.error({ err, docId: doc?.id }, 'feuille.hook.paroisses.error')
  }
}
