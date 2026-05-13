import type { CollectionAfterChangeHook } from 'payload'
import { logger } from '@/lib/logger'

/**
 * Hook afterChange sur Evenements.
 * Déclenche la régénération pour la/les semaines couvrant l'événement.
 * Limité à la semaine en cours + suivante (pas de pré-génération lointaine).
 */
export const feuilleHookEvenements: CollectionAfterChangeHook = ({ doc }) => {
  try {
    const paroissesRaw = doc?.paroisses
    if (!Array.isArray(paroissesRaw) || paroissesRaw.length === 0) {
      logger.warn({ docId: doc?.id }, 'feuille.hook.evenements.no_paroisses')
      return
    }

    const dateDebut = doc?.dateDebut ? new Date(doc.dateDebut as string) : null
    if (!dateDebut) {
      logger.warn({ docId: doc?.id }, 'feuille.hook.evenements.no_date')
      return
    }

    void (async () => {
      try {
        const { getPayload } = await import('payload')
        const config = (await import('@payload-config')).default
        const payload = await getPayload({ config })

        const { enqueueFeuilleRegeneration, getWeekStartFromDate } =
          await import('@/lib/feuille-paroissiale/enqueue-regeneration')

        const now = new Date()
        const currentWeek = getWeekStartFromDate(now)
        const nextWeek = new Date(currentWeek)
        nextWeek.setUTCDate(nextWeek.getUTCDate() + 7)
        const eventWeek = getWeekStartFromDate(dateDebut)

        // Ne déclencher que si l'événement est dans la semaine courante ou suivante
        if (
          eventWeek.getTime() !== currentWeek.getTime() &&
          eventWeek.getTime() !== nextWeek.getTime()
        ) {
          return
        }

        for (const p of paroissesRaw) {
          const paroisseId = typeof p === 'object' && p !== null ? (p.id ?? p) : p
          if (!paroisseId) continue

          const paroisse = await payload.findByID({
            collection: 'paroisses',
            id: paroisseId as string | number,
            depth: 0,
            overrideAccess: true,
          })
          const slug = (paroisse as unknown as { slug?: string }).slug
          if (typeof slug !== 'string') continue

          enqueueFeuilleRegeneration({
            paroisseSlug: slug,
            weekStart: eventWeek,
            source: 'evenement',
            triggerDocId: String(doc?.id ?? ''),
          })
        }
      } catch (err) {
        logger.error({ err, docId: doc?.id }, 'feuille.hook.evenements.async_error')
      }
    })()
  } catch (err) {
    logger.error({ err, docId: doc?.id }, 'feuille.hook.evenements.error')
  }
}
