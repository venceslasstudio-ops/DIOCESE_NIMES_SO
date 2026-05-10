// Validation Zod des searchParams du feed petites annonces

import { z } from 'zod'

export const VALID_PETITES_ANNONCES_CATEGORIES = [
  'don',
  'vente',
  'recherche',
  'service',
  'covoiturage',
  'colocation-temporaire',
  'aide-bricolage',
  'autre',
] as const

export type PetiteAnnonceCategorie = (typeof VALID_PETITES_ANNONCES_CATEGORIES)[number]

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/

const CursorPayloadSchema = z.object({
  publishedAt: z.string().regex(ISO_RE, 'publishedAt doit être au format ISO8601'),
  id: z.number().int().positive(),
})

export type PetiteAnnonceFeedCursor = z.infer<typeof CursorPayloadSchema>

export const PetiteAnnonceFeedParamsSchema = z.object({
  paroisse: z
    .enum([
      'toutes',
      'bethleem',
      'notre-dame-des-enfants',
      'caissargues',
      'saint-pierre',
      'saint-cesaire',
    ])
    .optional()
    .catch(undefined),
  categorie: z
    .enum(VALID_PETITES_ANNONCES_CATEGORIES)
    .optional()
    .catch(undefined),
})

export type PetiteAnnonceFeedParams = z.infer<typeof PetiteAnnonceFeedParamsSchema>

export function parsePetiteAnnonceFeedParams(
  raw: Record<string, string | string[] | undefined>,
): PetiteAnnonceFeedParams {
  const paroisse = typeof raw.paroisse === 'string' ? raw.paroisse : undefined
  const categorie = typeof raw.categorie === 'string' ? raw.categorie : undefined
  return PetiteAnnonceFeedParamsSchema.parse({ paroisse, categorie })
}

export function encodeCursor(cursor: PetiteAnnonceFeedCursor): string {
  return Buffer.from(JSON.stringify(cursor)).toString('base64url')
}

export function decodeCursor(raw: string): PetiteAnnonceFeedCursor | null {
  if (!raw || raw.length > 512) return null
  try {
    const json = Buffer.from(raw, 'base64url').toString('utf-8')
    const parsed = JSON.parse(json) as unknown
    return CursorPayloadSchema.parse(parsed)
  } catch {
    return null
  }
}
