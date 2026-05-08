'use server'

import { headers } from 'next/headers'
import { z } from 'zod'
import { getHomeliesFeed } from '../../lib/feed/homelies'
import { decodeHomeliesCursor, HomeliesParamsSchema } from '../../lib/feed/params-homelies'
import { checkKVRateLimit } from '../../lib/rate-limit/kv'
import type { Homely as Homelie } from '../../payload-types'
import { VALID_PAROISSES } from '../../lib/feed/params'

const LoadMoreInputSchema = z.object({
  cursor: z.string().min(1),
  paroisse: z.enum(VALID_PAROISSES).optional(),
  pretre: z.string().optional(),
})

export type LoadMoreHomeliesResult =
  | { ok: true; docs: Homelie[]; nextCursor: string | null; hasMore: boolean }
  | { ok: false; error: string; status: 400 | 429 }

export async function loadMoreHomelies(input: unknown): Promise<LoadMoreHomeliesResult> {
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

  const { cursor: rawCursor, paroisse, pretre } = parsed.data

  const cursor = decodeHomeliesCursor(rawCursor)
  if (!cursor) {
    return { ok: false, error: 'Cursor invalide.', status: 400 }
  }

  const feedParams = HomeliesParamsSchema.parse({ paroisse, pretre })
  const result = await getHomeliesFeed(feedParams, cursor)
  return { ok: true, ...result }
}
