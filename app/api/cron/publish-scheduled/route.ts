export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { logger } from '@/lib/logger'

type ScheduledCollection = 'annonces' | 'evenements'

const COLLECTIONS: ScheduledCollection[] = ['annonces', 'evenements']
const BATCH_LIMIT = 50

/**
 * POST /api/cron/publish-scheduled
 *
 * Déclenché toutes les 5 minutes (crons/index.ts). Passe en `published` les
 * annonces et événements `statut: scheduled` dont la date de programmation
 * est échue. Chaque update repasse par `payload.update` AVEC les hooks :
 * - annonces : validateStatutTransition (bypass `context.scheduledPublish`),
 *   wpSync, feuille paroissiale, notifications, revalidation cache, publishedAt.
 * - evenements : notification push « Nouvel événement », wpSync, revalidation.
 *
 * Idempotent : un doc publié sort de la requête `statut: scheduled`.
 * Défensif : si la colonne date_publication_programmee manque en DB
 * (migration 20260612_010000 non appliquée), la collection est ignorée
 * proprement et signalée dans la réponse.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const startMs = performance.now()
  const payload = await getPayload({ config })
  const nowIso = new Date().toISOString()

  const result: Record<ScheduledCollection, { published: number; errors: number }> = {
    annonces: { published: 0, errors: 0 },
    evenements: { published: 0, errors: 0 },
  }
  const skippedCollections: string[] = []

  for (const collection of COLLECTIONS) {
    let docs: { id: number; titre?: string | null }[] = []
    try {
      const found = await payload.find({
        collection,
        where: {
          and: [
            { statut: { equals: 'scheduled' } },
            { datePublicationProgrammee: { less_than_equal: nowIso } },
          ],
        },
        limit: BATCH_LIMIT,
        depth: 0,
        sort: 'datePublicationProgrammee',
      })
      docs = found.docs
    } catch (err) {
      // Drift DB probable (colonne/enum manquants — migration non appliquée).
      logger.warn(
        { op: 'cron.publish-scheduled', collection, err },
        'Collection ignorée — requête scheduled en échec (migration appliquée ?)',
      )
      skippedCollections.push(collection)
      continue
    }

    for (const doc of docs) {
      try {
        await payload.update({
          collection,
          id: doc.id,
          data: { statut: 'published' },
          // Transition système : pas d'utilisateur sur un cron. Le hook
          // validateStatutTransition n'autorise ce bypass que pour
          // scheduled → published.
          context: { scheduledPublish: true },
          overrideAccess: true,
        })
        result[collection].published++
        logger.info(
          { op: 'cron.publish-scheduled', collection, id: doc.id, titre: doc.titre },
          'Publication programmée exécutée',
        )
      } catch (err) {
        result[collection].errors++
        logger.error(
          { op: 'cron.publish-scheduled', collection, id: doc.id, err },
          'Échec de publication programmée',
        )
      }
    }
  }

  const durationMs = Math.round(performance.now() - startMs)
  logger.info(
    { op: 'cron.publish-scheduled', ...result, skippedCollections, durationMs },
    'Cron publish-scheduled terminé',
  )

  return NextResponse.json({ ok: true, ...result, skippedCollections, durationMs })
}
