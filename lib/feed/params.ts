// Validation Zod des searchParams du feed annonces — AC-2, AC-7, Security Requirements

import { z } from 'zod'

export const VALID_PAROISSES = [
  'toutes',
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
] as const

export const VALID_CATEGORIES = [
  'annonce',
  'evenement',
  'besoin',
  'offre',
  'urgence',
] as const

export type ParoisseSlug = (typeof VALID_PAROISSES)[number]
export type CategorieValue = (typeof VALID_CATEGORIES)[number]

// Cursor sérialisé en base64 d'un objet JSON { publishedAt: ISO8601, id: number }
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/

const CursorPayloadSchema = z.object({
  publishedAt: z.string().regex(ISO_RE, 'publishedAt doit être au format ISO8601'),
  id: z.number().int().positive(),
})

export type FeedCursor = z.infer<typeof CursorPayloadSchema>

export const FeedParamsSchema = z.object({
  paroisse: z
    .enum(VALID_PAROISSES)
    .optional()
    .catch(undefined),
  categorie: z
    .enum(VALID_CATEGORIES)
    .optional()
    .catch(undefined),
})

export type FeedParams = z.infer<typeof FeedParamsSchema>

export function parseFeedParams(raw: Record<string, string | string[] | undefined>): FeedParams {
  const paroisse = typeof raw.paroisse === 'string' ? raw.paroisse : undefined
  const categorie = typeof raw.categorie === 'string' ? raw.categorie : undefined
  return FeedParamsSchema.parse({ paroisse, categorie })
}

export function encodeCursor(cursor: FeedCursor): string {
  return Buffer.from(JSON.stringify(cursor)).toString('base64url')
}

export function decodeCursor(raw: string): FeedCursor | null {
  if (!raw || raw.length > 512) return null
  try {
    const json = Buffer.from(raw, 'base64url').toString('utf-8')
    const parsed = JSON.parse(json) as unknown
    return CursorPayloadSchema.parse(parsed)
  } catch {
    return null
  }
}
