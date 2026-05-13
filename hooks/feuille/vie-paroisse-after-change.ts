import type { CollectionAfterChangeHook } from 'payload'
import { logger } from '@/lib/logger'

/**
 * Hook afterChange sur VieParoisse.
 * Déclenche la régénération pour la semaine couvrant `dateEvenement`.
 */
export const feuilleHookVieParoisse: CollectionAfterChangeHook = ({ doc }) => {
  try {
    const paroisseId =
      doc?.paroisse && typeof doc.paroisse === 'object'
        ? (doc.paroisse.id ?? doc.paroisse)
        : doc?.paroisse

    if (!paroisseId) {
      logger.warn({ docId: doc?.id }, 'feuille.hook.vie-paroisse.no_paroisse')
      return
    }

    const dateEvenement = doc?.dateEvenement ? new Date(doc.dateEvenement as string) : null
    if (!dateEvenement) {
      logger.warn({ docId: doc?.id }, 'feuille.hook.vie-paroisse.no_date')
      return
    }

    void (async () => {
      try {
        const { getPayload } = await import('payload')
        const config = (await import('@payload-config')).default
        const payload = await getPayload({ config })

        const paroisse = await payload.findByID({
          collection: 'paroisses',
          id: paroisseId as string | number,
          depth: 0,
          overrideAccess: true,
        })
        const slug = (paroisse as unknown as { slug?: string }).slug
        if (typeof slug !== 'string') {
          logger.warn({ paroisseId }, 'feuille.hook.vie-paroisse.no_slug')
          return
        }

        const { enqueueFeuilleRegeneration, getWeekStartFromDate } =
          await import('@/lib/feuille-paroissiale/enqueue-regeneration')
        const weekStart = getWeekStartFromDate(dateEvenement)
        enqueueFeuilleRegeneration({
          paroisseSlug: slug,
          weekStart,
          source: 'vie-paroisse',
          triggerDocId: String(doc?.id ?? ''),
        })
      } catch (err) {
        logger.error({ err, docId: doc?.id }, 'feuille.hook.vie-paroisse.async_error')
      }
    })()
  } catch (err) {
    logger.error({ err, docId: doc?.id }, 'feuille.hook.vie-paroisse.error')
  }
}
