import { z } from 'zod'
import { VALID_PAROISSES } from './params'

export type ParoisseSlug = (typeof VALID_PAROISSES)[number]

// Cursor sérialisé en base64 d'un objet JSON { date: ISO8601, id: number }
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/

const CursorHomeliesSchema = z.object({
  date: z.string().regex(ISO_RE, 'date doit être au format ISO8601').or(z.string().datetime()),
  id: z.union([z.number(), z.string()]), // Payload uses string IDs sometimes for Postgres? Actually ID is probably string or number, let's accept both.
})

export type HomeliesCursor = z.infer<typeof CursorHomeliesSchema>

export const HomeliesParamsSchema = z.object({
  paroisse: z
    .enum(VALID_PAROISSES)
    .optional()
    .catch(undefined),
  pretre: z
    .string()
    .optional()
    .catch(undefined),
})

export type HomeliesParams = z.infer<typeof HomeliesParamsSchema>

export function parseHomeliesParams(raw: Record<string, string | string[] | undefined>): HomeliesParams {
  const paroisse = typeof raw.paroisse === 'string' ? raw.paroisse : undefined
  const pretre = typeof raw.pretre === 'string' ? raw.pretre : undefined
  return HomeliesParamsSchema.parse({ paroisse, pretre })
}

export function encodeHomeliesCursor(cursor: HomeliesCursor): string {
  return Buffer.from(JSON.stringify(cursor)).toString('base64url')
}

export function decodeHomeliesCursor(raw: string): HomeliesCursor | null {
  if (!raw || raw.length > 512) return null
  try {
    const json = Buffer.from(raw, 'base64url').toString('utf-8')
    const parsed = JSON.parse(json) as unknown
    return CursorHomeliesSchema.parse(parsed)
  } catch {
    return null
  }
}
