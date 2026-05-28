import 'server-only'
import { createServerClient } from '@/lib/supabase/server'
import type { NotificationRow } from '@/lib/supabase/types'

export type NotificationItem = {
  id: number
  type: string
  title: string
  body: string | null
  url: string | null
  imageUrl: string | null
  read: boolean
  groupKey: string | null
  createdAt: string
}

export type NotificationGroups = {
  unreadCount: number
  weekCount: number
  urgent: NotificationItem[]
  now: NotificationItem[]
  earlier: NotificationItem[]
  older: NotificationItem[]
}

const URGENT_TYPES = new Set(['moderation', 'systeme'])

function mapNotif(row: NotificationRow): NotificationItem {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    url: row.url,
    imageUrl: row.image_url,
    read: Boolean(row.read),
    groupKey: row.group_key,
    createdAt: row.created_at,
  }
}

/** Récupère + groupe les notifications d'un user (par supabase_uid). Pas de cache (temps réel). */
export async function getNotificationsGroupedForUser(
  supabaseUid: string,
): Promise<NotificationGroups> {
  const supabase = await createServerClient()
  // Resolve Payload user id
  const { data: userRow } = await supabase
    .from('utilisateurs')
    .select('id')
    .eq('supabase_uid', supabaseUid)
    .maybeSingle()
  if (!userRow) {
    return { unreadCount: 0, weekCount: 0, urgent: [], now: [], earlier: [], older: [] }
  }
  const uid = (userRow as { id: number }).id
  const { data, error } = await supabase
    .from('notifications')
    .select('id, type, title, body, url, image_url, read, group_key, created_at')
    .eq('user_id', uid)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) {
    // eslint-disable-next-line no-console
    console.error('[contrib/get-notifications] error', error.message)
    return { unreadCount: 0, weekCount: 0, urgent: [], now: [], earlier: [], older: [] }
  }
  const all = ((data ?? []) as NotificationRow[]).map(mapNotif)
  const now = Date.now()
  const sixHours = 6 * 60 * 60 * 1000
  const oneWeek = 7 * 24 * 60 * 60 * 1000

  const urgent: NotificationItem[] = []
  const nowGroup: NotificationItem[] = []
  const earlier: NotificationItem[] = []
  const older: NotificationItem[] = []

  let unreadCount = 0
  let weekCount = 0
  for (const n of all) {
    if (!n.read) unreadCount++
    const t = new Date(n.createdAt).getTime()
    const age = now - t
    if (age < oneWeek) weekCount++
    if (!n.read && URGENT_TYPES.has(n.type)) {
      urgent.push(n)
      continue
    }
    if (age < sixHours) nowGroup.push(n)
    else if (age < oneWeek) earlier.push(n)
    else older.push(n)
  }
  return { unreadCount, weekCount, urgent, now: nowGroup, earlier, older }
}
