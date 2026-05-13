import type { CollectionAfterChangeHook } from 'payload'
import { logger } from '@/lib/logger'

/**
 * Hook afterChange sur Annonces.
 * Déclenche la régénération de la feuille de la semaine couvrant
 * la date de publication (ou createdAt en fallback).
 */
export const feuilleHookAnnonces: CollectionAfterChangeHook = ({ doc }) => {
  try {
    const paroisseId =
      doc?.paroisse && typeof doc.paroisse === 'object'
        ? (doc.paroisse.id ?? doc.paroisse)
        : doc?.paroisse

    if (!paroisseId) {
      logger.warn({ docId: doc?.id }, 'feuille.hook.annonces.no_paroisse')
      return
    }

    // Récupération async du slug paroisse — on ne bloque pas le save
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
          logger.warn({ paroisseId }, 'feuille.hook.annonces.no_slug')
          return
        }

        const dateField = doc?.publishedAt ?? doc?.createdAt
        if (!dateField) {
          logger.warn({ docId: doc?.id }, 'feuille.hook.annonces.no_date')
          return
        }

        const { enqueueFeuilleRegeneration, getWeekStartFromDate } =
          await import('@/lib/feuille-paroissiale/enqueue-regeneration')
        const weekStart = getWeekStartFromDate(new Date(dateField as string))
        enqueueFeuilleRegeneration({
          paroisseSlug: slug,
          weekStart,
          source: 'annonce',
          triggerDocId: String(doc?.id),
        })
      } catch (err) {
        logger.error({ err, docId: doc?.id }, 'feuille.hook.annonces.async_error')
      }
    })()
  } catch (err) {
    logger.error({ err, docId: doc?.id }, 'feuille.hook.annonces.error')
  }
}
