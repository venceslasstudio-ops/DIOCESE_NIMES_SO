import { subDays } from 'date-fns'

import { getPayload } from '@/lib/payload/getPayloadHMR'
import { logger } from '../logger'

import type { Where } from 'payload'

const FALLBACK_INTENTION = {
  texte:
    'Prions pour notre communauté et pour toutes les personnes qui nous sont chères, afin que la paix et la joie les accompagnent.',
  anonyme: true,
  prenom: null,
  fallback: true,
} as const

export const fetchRandomIntention = async () => {
  try {
    const payload = await getPayload()
    const thirtyDaysAgo = subDays(new Date(), 30)

    const where: Where = {
      and: [
        { statut: { equals: 'approved' } },
        { createdAt: { greater_than: thirtyDaysAgo.toISOString() } },
      ],
    }

    const { totalDocs } = await payload.count({
      collection: 'intentions-priere',
      where,
    })

    if (totalDocs === 0) {
      return FALLBACK_INTENTION
    }

    const randomIndex = Math.floor(Math.random() * totalDocs)

    const result = await payload.find({
      collection: 'intentions-priere',
      where,
      limit: 1,
      page: randomIndex + 1,
    })

    const selected = result.docs[0]

    if (!selected) {
      return FALLBACK_INTENTION
    }

    return {
      texte: selected.texte,
      anonyme: selected.anonyme,
      prenom: selected.prenom,
      fallback: false,
    }
  } catch (error) {
    logger.error({ error }, "Erreur lors de la récupération de l'intention du jour")
    return FALLBACK_INTENTION
  }
}

// unstable_cache est no-op sur CF Workers stateless — le cache edge est géré
// par revalidate au niveau de la route ISR (revalidate = 60 sur /prier/intentions).
export const getIntentionDuJour = fetchRandomIntention
