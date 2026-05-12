import { getPayload } from 'payload'
import config from '@payload-config'

import { LRU } from '@/lib/cache/lru'

const blockCache = new LRU<string, boolean>(1000)

function cacheKey(a: string | number, b: string | number): string {
  const sA = String(a)
  const sB = String(b)
  return sA < sB ? `${sA}:${sB}` : `${sB}:${sA}`
}

export async function isBlocked(
  viewerId: string | number,
  otherId: string | number,
): Promise<boolean> {
  if (String(viewerId) === String(otherId)) return false

  const key = cacheKey(viewerId, otherId)
  const cached = blockCache.get(key)
  if (cached !== undefined) return cached

  try {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'blocked-users',
      where: {
        or: [
          { and: [{ user: { equals: viewerId } }, { blocked: { equals: otherId } }] },
          { and: [{ user: { equals: otherId } }, { blocked: { equals: viewerId } }] },
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const result = docs.length > 0
    blockCache.set(key, result)
    return result
  } catch {
    return false
  }
}

export function invalidateBlockCache(a: string | number, b: string | number): void {
  const key = cacheKey(a, b)
  blockCache.delete(key)
}
