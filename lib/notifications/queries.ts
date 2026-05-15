import 'server-only'

import type { PostgresAdapter } from '@payloadcms/db-postgres'
import type { BasePayload } from 'payload'

import type { Notification } from '@/payload-types'

type NotificationType = Notification['type']

export type NotificationFilter = 'all' | 'unread'

export interface NotificationCursor {
  createdAt: string
  id: number
}

interface NotificationRow {
  id: number
  user_id: number
  type: NotificationType
  title: string
  body: string | null
  url: string
  image_url: string | null
  read: boolean | null
  read_at: Date | string | null
  group_key: string | null
  meta: Record<string, unknown> | null
  delivered_via: { push?: boolean; email?: boolean } | null
  updated_at: Date | string
  created_at: Date | string
}

function poolFromPayload(payload: BasePayload) {
  const adapter = payload.db as unknown as PostgresAdapter
  return adapter.pool
}

function iso(value: Date | string | null): string | null {
  if (value === null) return null
  return value instanceof Date ? value.toISOString() : value
}

function toNotification(row: NotificationRow): Notification {
  return {
    id: row.id,
    user: row.user_id,
    type: row.type,
    title: row.title,
    body: row.body,
    url: row.url,
    imageUrl: row.image_url,
    read: row.read ?? false,
    readAt: iso(row.read_at),
    groupKey: row.group_key,
    meta: row.meta,
    deliveredVia: row.delivered_via,
    updatedAt: iso(row.updated_at) ?? new Date().toISOString(),
    createdAt: iso(row.created_at) ?? new Date().toISOString(),
  }
}

export async function listNotifications(
  payload: BasePayload,
  input: {
    userId: number
    limit: number
    filter: NotificationFilter
    cursor?: NotificationCursor | null
  },
): Promise<{ items: Notification[]; totalCount: number; unreadCount: number }> {
  const pool = poolFromPayload(payload)
  const params: (string | number | boolean)[] = [input.userId]
  const where = ['user_id = $1']

  if (input.filter === 'unread') {
    params.push(false)
    where.push(`read = $${String(params.length)}`)
  }

  if (input.cursor) {
    params.push(input.cursor.createdAt)
    const createdAtParam = params.length
    params.push(input.cursor.id)
    const idParam = params.length
    where.push(
      `(created_at < $${String(createdAtParam)} OR (created_at = $${String(createdAtParam)} AND id < $${String(idParam)}))`,
    )
  }

  params.push(input.limit)
  const limitParam = params.length
  const whereSql = where.join(' AND ')

  const countParams = input.filter === 'unread' ? [input.userId, false] : [input.userId]
  const countWhere = input.filter === 'unread' ? 'user_id = $1 AND read = $2' : 'user_id = $1'

  const [itemsResult, totalResult, unreadResult] = await Promise.all([
    pool.query<NotificationRow>(
      `SELECT id, user_id, type, title, body, url, image_url, read, read_at, group_key, meta, delivered_via, updated_at, created_at
       FROM notifications
       WHERE ${whereSql}
       ORDER BY created_at DESC, id DESC
       LIMIT $${String(limitParam)}`,
      params,
    ),
    pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM notifications WHERE ${countWhere}`,
      countParams,
    ),
    pool.query<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM notifications WHERE user_id = $1 AND read = false',
      [input.userId],
    ),
  ])

  return {
    items: itemsResult.rows.map(toNotification),
    totalCount: Number(totalResult.rows[0]?.count ?? 0),
    unreadCount: Number(unreadResult.rows[0]?.count ?? 0),
  }
}

export async function countUnreadNotifications(
  payload: BasePayload,
  userId: number,
): Promise<number> {
  const pool = poolFromPayload(payload)
  const result = await pool.query<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM notifications WHERE user_id = $1 AND read = false',
    [userId],
  )
  return Number(result.rows[0]?.count ?? 0)
}

export async function markNotificationRead(
  payload: BasePayload,
  input: { userId: number; notificationId: number },
): Promise<'updated' | 'already-read' | 'forbidden' | 'not-found'> {
  const pool = poolFromPayload(payload)
  const now = new Date().toISOString()
  const result = await pool.query<{ id: number; read: boolean | null }>(
    `UPDATE notifications
     SET read = true, read_at = COALESCE(read_at, $3), updated_at = now()
     WHERE id = $1 AND user_id = $2 AND read = false
     RETURNING id, read`,
    [input.notificationId, input.userId, now],
  )

  if ((result.rowCount ?? 0) > 0) return 'updated'

  const existing = await pool.query<{ user_id: number; read: boolean | null }>(
    'SELECT user_id, read FROM notifications WHERE id = $1',
    [input.notificationId],
  )

  if ((existing.rowCount ?? 0) === 0) return 'not-found'
  if (existing.rows[0]?.user_id !== input.userId) return 'forbidden'
  return 'already-read'
}

export async function markAllNotificationsRead(
  payload: BasePayload,
  userId: number,
): Promise<number> {
  const pool = poolFromPayload(payload)
  const now = new Date().toISOString()
  const result = await pool.query<{ id: number }>(
    `UPDATE notifications
     SET read = true, read_at = COALESCE(read_at, $2), updated_at = now()
     WHERE user_id = $1 AND read = false
     RETURNING id`,
    [userId, now],
  )
  return result.rowCount ?? 0
}

export async function cleanupOldNotifications(
  payload: BasePayload,
  input: { readCutoff: string; unreadCutoff: string; limit: number },
): Promise<number> {
  const pool = poolFromPayload(payload)
  const result = await pool.query<{ id: number }>(
    `WITH doomed AS (
       SELECT id
       FROM notifications
       WHERE (read = true AND created_at < $1)
          OR (read = false AND created_at < $2)
       ORDER BY created_at ASC, id ASC
       LIMIT $3
     )
     DELETE FROM notifications
     USING doomed
     WHERE notifications.id = doomed.id
     RETURNING notifications.id`,
    [input.readCutoff, input.unreadCutoff, input.limit],
  )
  return result.rowCount ?? 0
}
