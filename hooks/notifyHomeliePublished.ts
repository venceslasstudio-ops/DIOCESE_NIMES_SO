/**
 * Hook afterChange sur la collection Homelies.
 * Appelle enqueueNotification quand une homélie est créée.
 */

import type { CollectionAfterChangeHook } from 'payload'

import { enqueueNotification } from '@/lib/notifications/notification-queue'
import type { Homelie } from '@/payload-types'

export const notifyHomeliePublished: CollectionAfterChangeHook = async ({
  doc,
  operation,
  req,
}) => {
  // AC-3: Déclencher uniquement si l'homélie vient d'être insérée (operation = create).
  if (operation !== 'create') {
    return
  }

  const log = req.payload.logger
  const homelie = doc as Homelie

  let targetParoisseSlug = ''

  // AC-4: Récupération du slug de la paroisse pour le ciblage de la notification
  if (homelie.paroisse && typeof homelie.paroisse === 'object') {
    // La relation est déjà peuplée
    targetParoisseSlug = (homelie.paroisse as { slug: string }).slug
  } else if (homelie.paroisse) {
    // La relation n'est pas peuplée (ID uniquement), on doit la fetcher
    try {
      const paroisseDoc = await req.payload.findByID({
        collection: 'paroisses',
        id: homelie.paroisse,
        depth: 0,
      })
      targetParoisseSlug = paroisseDoc.slug
    } catch (err) {
      log.error(
        { err, id: homelie.id },
        "[STUB] notifyHomeliePublished - Impossible d'obtenir la paroisse",
      )
      return
    }
  }

  if (!targetParoisseSlug) {
    log.warn(
      { id: homelie.id },
      '[STUB] notifyHomeliePublished - Pas de paroisse associée, notification ignorée',
    )
    return
  }

  log.info(
    `[STUB] notifyHomeliePublished - Déclenchement notification pour l'homélie ${String(homelie.id)}`,
  )

  // AC-4: Payload typé exact demandé par la story
  const payload: Parameters<typeof enqueueNotification>[0] = {
    type: 'homelie',
    title: 'Nouvelle homélie',
    body: "L'homélie est disponible.",
    url: `/prier/homelies/${homelie.slug ?? ''}`,
    targetParoisses: [targetParoisseSlug],
  }

  // AC-5: Appel fire-and-forget (void) avec gestion d'erreur
  void enqueueNotification(payload).catch((err: unknown) => {
    log.error({ err }, '[STUB] notifyHomeliePublished - enqueueNotification a échoué')
  })
}
