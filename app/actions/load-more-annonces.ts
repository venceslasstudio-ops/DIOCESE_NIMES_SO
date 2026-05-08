'use server'

import { headers } from 'next/headers'
import { z } from 'zod'
import { getAnnoncesFeed } from '../../lib/feed/annonces'
import {
  decodeCursor,
  FeedParamsSchema,
  VALID_PAROISSES,
  VALID_CATEGORIES,
} from '../../lib/feed/params'
import { checkKVRateLimit } from '../../lib/rate-limit/kv'
import type { Annonce } from '../../payload-types'

const LoadMoreInputSchema = z.object({
  cursor: z.string().min(1),
  paroisse: z.enum(VALID_PAROISSES).optional(),
  categorie: z.enum(VALID_CATEGORIES).optional(),
})

export type LoadMoreResult =
  | { ok: true; docs: Annonce[]; nextCursor: string | null; hasMore: boolean }
  | { ok: false; error: string; status: 400 | 429 }

export async function loadMoreAnnonces(input: unknown): Promise<LoadMoreResult> {
  const headersList = await headers()
  const ip =
    headersList.get('cf-connecting-ip') ??
    headersList.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'

  const { allowed } = await checkKVRateLimit(ip, 60, 60, 'load-more')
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

  const feedParams = FeedParamsSchema.parse({ paroisse, categorie })
  const result = await getAnnoncesFeed(feedParams, cursor)
  return { ok: true, ...result }
}
