// Pagination cursor-based générique sur n'importe quelle collection Payload.
// Cursor composite = `${createdAtISO}__${id}` — stable même quand plusieurs
// docs partagent la même seconde. Tri par défaut : `-createdAt`.

import type { Payload, Where } from 'payload'

export type PaginateInput = {
  cursor?: string | null
  limit?: number
  where?: Where
  sort?: string
}

export type PaginatedResult<T> = {
  docs: T[]
  nextCursor: string | null
  hasMore: boolean
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const decodeCursor = (cursor: string | null | undefined) => {
  if (!cursor) return null
  const [createdAt, id] = cursor.split('__')
  if (!createdAt || !id) return null
  if (!ISO_RE.test(createdAt)) return null
  return { createdAt, id }
}

const encodeCursor = (createdAt: string | Date, id: string | number): string => {
  const iso = createdAt instanceof Date ? createdAt.toISOString() : createdAt
  return `${iso}__${id}`
}

const isDescending = (sort: string): boolean => sort.startsWith('-')

const cursorOp = (desc: boolean) => (desc ? 'less_than' : 'greater_than')

export async function paginate<T extends { id: string | number; createdAt: string | Date }>(
  payload: Payload,
  collection: Parameters<Payload['find']>[0]['collection'],
  { cursor, limit = 20, where, sort = '-createdAt' }: PaginateInput = {},
): Promise<PaginatedResult<T>> {
  const effectiveLimit = Math.max(1, limit)
  const desc = isDescending(sort)
  const decoded = decodeCursor(cursor)

  const cursorWhere: Where | undefined = decoded
    ? {
        or: [
          { createdAt: { [cursorOp(desc)]: decoded.createdAt } },
          {
            and: [
              { createdAt: { equals: decoded.createdAt } },
              { id: { [cursorOp(desc)]: decoded.id } },
            ],
          },
        ],
      }
    : undefined

  const finalWhere: Where | undefined =
    where && cursorWhere ? { and: [where, cursorWhere] } : (where ?? cursorWhere)

  const result = await payload.find({
    collection,
    where: finalWhere,
    limit: effectiveLimit + 1,
    sort,
    depth: 1,
  })

  const docs = result.docs as unknown as T[]
  const hasMore = docs.length > effectiveLimit
  const sliced = hasMore ? docs.slice(0, effectiveLimit) : docs
  const last = sliced[sliced.length - 1]
  const nextCursor = hasMore && last ? encodeCursor(last.createdAt, last.id) : null

  return { docs: sliced, nextCursor, hasMore }
}
