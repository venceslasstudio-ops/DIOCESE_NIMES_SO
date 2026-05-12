'use server'

import { headers } from 'next/headers'
import { z } from 'zod'

import { getHomeFeed } from '../../lib/home/get-home-feed'
import { decodeHomeCursor } from '../../lib/home/cursor'
import type { HomeFeedResult } from '../../lib/home/types'
import { checkKVRateLimit } from '../../lib/rate-limit/kv'
import { VALID_PAROISSES } from '../../lib/feed/params'

const LoadMoreInputSchema = z.object({
  cursor: z.string().min(1),
  paroisse: z.enum(VALID_PAROISSES).optional(),
  type: z.enum(['tout', 'annonces', 'evenements', 'homelies']).optional(),
})

export type LoadMoreHomeFeedResult =
  | { ok: true; docs: HomeFeedResult['docs']; nextCursor: string | null; hasMore: boolean }
  | { ok: false; error: string; status: 400 | 429 }

export async function loadMoreHomeFeed(input: unknown): Promise<LoadMoreHomeFeedResult> {
  const headersList = await headers()
  const ip =
    headersList.get('cf-connecting-ip') ??
    headersList.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'

  const { allowed } = await checkKVRateLimit(ip, 60, 60, 'load-more-home')
  if (!allowed) {
    return { ok: false, error: 'Trop de requêtes. Réessayez dans un moment.', status: 429 }
  }

  const parsed = LoadMoreInputSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Paramètres invalides.', status: 400 }
  }

  const { cursor: rawCursor, paroisse, type } = parsed.data

  const cursor = decodeHomeCursor(rawCursor)
  if (!cursor) {
    return { ok: false, error: 'Cursor invalide.', status: 400 }
  }

  const result = await getHomeFeed({
    paroisseSlug: paroisse ?? 'toutes',
    cursor: rawCursor,
    type: type ?? 'tout',
  })

  return { ok: true, ...result }
}
