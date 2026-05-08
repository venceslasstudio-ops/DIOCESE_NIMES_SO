import 'server-only'
import type { Where } from 'payload'
import { z } from 'zod'

import type { Media, Paroisse, VieParoisse } from '../../payload-types'
import { getPayload } from '../payload/getPayloadHMR'
import { paginate, type PaginatedResult } from '../payload/paginate'

const VALID_PAROISSES = [
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
] as const

const validTypeSchema = z.enum(['deces', 'mariage', 'bapteme'])

export type VieParoisseItem = Omit<VieParoisse, 'paroisse' | 'photo'> & {
  paroisse: Pick<Paroisse, 'id' | 'nom' | 'slug' | 'couleur'>
  photo: Pick<Media, 'id' | 'url' | 'alt' | 'width' | 'height'> | null
}

function sanitizeParoisseSlug(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  if ((VALID_PAROISSES as readonly string[]).includes(raw)) return raw
  return null
}

function buildWhere(paroisseSlug: string | null, type?: string | null): Where | undefined {
  const clauses: Where[] = []

  const validSlug = sanitizeParoisseSlug(paroisseSlug)
  if (validSlug) {
    clauses.push({ 'paroisse.slug': { equals: validSlug } })
  }

  const typeParsed = validTypeSchema.safeParse(type)
  if (typeParsed.success) {
    clauses.push({ type: { equals: typeParsed.data } })
  }

  if (clauses.length === 0) return undefined
  if (clauses.length === 1) return clauses[0]
  return { and: clauses }
}

export async function getRecentVieParoisse(
  paroisseSlug?: string | null,
  limit = 6,
): Promise<VieParoisseItem[]> {
  const payload = await getPayload()
  const where = buildWhere(paroisseSlug ?? null, null)

  const res = await payload.find({
    collection: 'vie-paroisse',
    where,
    limit,
    sort: '-dateEvenement',
    depth: 1,
    overrideAccess: false,
  })

  return res.docs as unknown as VieParoisseItem[]
}

export async function getPaginatedVieParoisse(opts: {
  paroisseSlug?: string | null
  type?: string | null
  cursor?: string | null
  limit?: number
}): Promise<PaginatedResult<VieParoisseItem>> {
  const payload = await getPayload()
  const where = buildWhere(opts.paroisseSlug ?? null, opts.type ?? null)

  return paginate<VieParoisseItem>(payload, 'vie-paroisse', {
    cursor: opts.cursor ?? null,
    limit: opts.limit ?? 20,
    where,
    sort: '-dateEvenement',
    cursorField: 'dateEvenement',
  })
}
