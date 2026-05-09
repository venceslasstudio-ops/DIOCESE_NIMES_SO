'use server'

import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { expandEvenementOccurrences } from '@/lib/calendar/expand-rrule'
import { z } from 'zod'
import { headers } from 'next/headers'

import type { EvenementOccurrence } from '@/lib/calendar/expand-rrule'

const CursorSchema = z.object({
  dateDebut: z.string(),
})

export async function loadMoreEvenements(
  rawCursor: unknown,
  paroisse: string | null,
): Promise<{
  occurrences: EvenementOccurrence[]
  hasMore: boolean
  error: 'rate_limit' | 'invalid_cursor' | null
}> {
  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`load-more-evenements:${ip}`, 30, 60)
  if (!allowed) return { occurrences: [], hasMore: false, error: 'rate_limit' as const }

  const cursor = CursorSchema.safeParse(rawCursor)
  if (!cursor.success) return { occurrences: [], hasMore: false, error: 'invalid_cursor' as const }

  const payload = await getPayload()
  const rangeEnd = new Date(new Date(cursor.data.dateDebut).getTime() + 30 * 24 * 60 * 60 * 1000)

  const { docs } = await payload.find({
    collection: 'evenements',
    where: {
      and: [
        { statut: { equals: 'published' } },
        { dateDebut: { greater_than: cursor.data.dateDebut } },
        { dateDebut: { less_than_equal: rangeEnd.toISOString() } },
        ...(paroisse && paroisse !== 'toutes' ? [{ 'paroisses.slug': { equals: paroisse } }] : []),
      ],
    },
    sort: 'dateDebut',
    limit: 50,
    depth: 1,
  })

  const occurrences = docs.flatMap((e) =>
    expandEvenementOccurrences(e, new Date(cursor.data.dateDebut), rangeEnd),
  )
  occurrences.sort((a, b) => a.dateDebut.getTime() - b.dateDebut.getTime())

  // To avoid duplicating the exact same event if they share the exact same start date,
  // we filter out ones that might exactly match the cursor, though `greater_than` usually handles this for the base event,
  // but RRULE occurrences could theoretically match. We assume strict inequality is fine.
  const nextOccurrences = occurrences.filter(
    (o) => o.dateDebut.getTime() > new Date(cursor.data.dateDebut).getTime(),
  )

  return {
    occurrences: nextOccurrences.slice(0, 20),
    hasMore: docs.length === 50 || nextOccurrences.length > 20,
    error: null,
  }
}
