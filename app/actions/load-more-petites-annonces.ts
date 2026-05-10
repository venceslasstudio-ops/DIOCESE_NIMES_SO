'use server'

import { headers } from 'next/headers'
import { z } from 'zod'
import { getPetitesAnnoncesFeed } from '../../lib/feed/petites-annonces'
import {
  decodeCursor,
  PetiteAnnonceFeedParamsSchema,
  VALID_PETITES_ANNONCES_CATEGORIES,
} from '../../lib/feed/petites-annonces-params'
import { checkKVRateLimit } from '../../lib/rate-limit/kv'
import type { PetitesAnnonce } from '../../payload-types'

const LoadMoreInputSchema = z.object({
  cursor: z.string().min(1),
  paroisse: z
    .enum([
      'toutes',
      'bethleem',
      'notre-dame-des-enfants',
      'caissargues',
      'saint-pierre',
      'saint-cesaire',
    ])
    .optional(),
  categorie: z.enum(VALID_PETITES_ANNONCES_CATEGORIES).optional(),
})

export type LoadMorePetitesAnnoncesResult =
  | {
      ok: true
      docs: PetitesAnnonce[]
      nextCursor: string | null
      hasMore: boolean
    }
  | { ok: false; error: string; status: 400 | 429 }

export async function loadMorePetitesAnnonces(
  input: unknown,
): Promise<LoadMorePetitesAnnoncesResult> {
  const headersList = await headers()
  const ip =
    headersList.get('cf-connecting-ip') ??
    headersList.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'

  const { allowed } = await checkKVRateLimit(ip, 60, 60, 'load-more-pa')
  if (!allowed) {
    return { ok: false, error: 'Trop de requêtes. Réessayez dans un moment.', status: 429 }
  }

  const parsed = LoadMoreInputSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Paramètres invalides.', status: 400 }
  }

  const { cursor: rawCursor, paroisse, categorie } = parsed.data

  const cursor = decodeCursor(rawCursor)
  if (!cursor) {
    return { ok: false, error: 'Cursor invalide.', status: 400 }
  }

  const feedParams = PetiteAnnonceFeedParamsSchema.parse({ paroisse, categorie })
  const result = await getPetitesAnnoncesFeed(feedParams, cursor)
  return { ok: true, ...result }
}
