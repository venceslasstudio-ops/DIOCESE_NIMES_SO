// Pagination cursor-based générique sur n'importe quelle collection Payload.
// Cursor composite = `${fieldValueISO}__${id}` — stable même quand plusieurs
// docs partagent la même valeur. Tri par défaut : `-createdAt`.
// `cursorField` doit correspondre au champ de tri principal (sans le `-`).

import type { Payload, Where } from 'payload'

export interface PaginateInput {
  cursor?: string | null
  limit?: number
  where?: Where
  sort?: string
  cursorField?: string
}

export interface PaginatedResult<T> {
  docs: T[]
  nextCursor: string | null
  hasMore: boolean
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

const decodeCursor = (cursor: string | null | undefined) => {
  if (!cursor) return null
  const sep = cursor.indexOf('__')
  if (sep === -1) return null
  const fieldValue = cursor.slice(0, sep)
  const id = cursor.slice(sep + 2)
  if (!fieldValue || !id) return null
  if (!ISO_RE.test(fieldValue)) return null
  return { fieldValue, id }
}

const encodeCursor = (fieldValue: string | Date, id: string | number): string => {
  const iso = fieldValue instanceof Date ? fieldValue.toISOString() : fieldValue
  return `${iso}__${String(id)}`
}

const isDescending = (sort: string): boolean => sort.startsWith('-')

const cursorOp = (desc: boolean) => (desc ? 'less_than' : 'greater_than')

export async function paginate<T extends { id: string | number } & Record<string, unknown>>(
  payload: Payload,
  collection: Parameters<Payload['find']>[0]['collection'],
  { cursor, limit = 20, where, sort = '-createdAt', cursorField }: PaginateInput = {},
): Promise<PaginatedResult<T>> {
  const effectiveLimit = Math.max(1, limit)
  const desc = isDescending(sort)
  const sortField = sort.replace(/^-/, '') || 'createdAt'
  const field = cursorField ?? sortField
  const decoded = decodeCursor(cursor)

  const cursorWhere: Where | undefined = decoded
    ? {
        or: [
          { [field]: { [cursorOp(desc)]: decoded.fieldValue } },
          {
            and: [
              { [field]: { equals: decoded.fieldValue } },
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
  const lastFieldValue = last ? (last[field] as string | Date | undefined) : undefined
  const nextCursor =
    hasMore && last && lastFieldValue ? encodeCursor(lastFieldValue, last.id) : null

  return { docs: sliced, nextCursor, hasMore }
}
