import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { listNotifications } from '@/lib/notifications/queries'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 50

function encodeCursor(createdAt: string, id: number): string {
  return Buffer.from(`${createdAt}::${String(id)}`).toString('base64url')
}

function decodeCursor(cursor: string): { createdAt: string; id: number } | null {
  try {
    const decoded = Buffer.from(cursor, 'base64url').toString('utf-8')
    const parts = decoded.split('::')
    if (parts.length !== 2) return null
    const [createdAt, idRaw] = parts
    if (!createdAt || !idRaw) return null
    const id = Number(idRaw)
    if (Number.isNaN(id)) return null
    return { createdAt, id }
  } catch {
    return null
  }
}

/**
 * GET /api/notifications?cursor=&limit=20&filter=all|unread
 *
 * Liste paginée (cursor) des notifications du user connecté.
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const searchParams = req.nextUrl.searchParams
  const cursor = searchParams.get('cursor')
  const limitRaw = Number(searchParams.get('limit') ?? DEFAULT_LIMIT)
  const limit = Math.min(Math.max(1, Number.isNaN(limitRaw) ? DEFAULT_LIMIT : limitRaw), MAX_LIMIT)
  const filter = searchParams.get('filter') === 'unread' ? 'unread' : 'all'

  try {
    const payload = await getPayload({ config })
    const decodedCursor = cursor ? decodeCursor(cursor) : null
    const { items, unreadCount, totalCount } = await listNotifications(payload, {
      userId: user.id,
      limit,
      filter,
      cursor: decodedCursor,
    })

    // Compute nextCursor
    let nextCursor: string | null = null
    if (items.length === limit && items.length > 0) {
      const last = items.at(-1)
      if (last) {
        nextCursor = encodeCursor(last.createdAt, last.id)
      }
    }

    return NextResponse.json(
      {
        items,
        nextCursor,
        unreadCount: Math.min(unreadCount, 99),
        totalCount,
      },
      {
        headers: { 'Cache-Control': 'private, no-store' },
      },
    )
  } catch (err) {
    logger.error(
      {
        op: 'notifications.list',
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
      },
      'notifications.list.error',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
