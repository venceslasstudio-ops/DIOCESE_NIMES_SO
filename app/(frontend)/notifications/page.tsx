import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { listNotifications, markAllNotificationsRead } from '@/lib/notifications/queries'
import { NotificationsList } from './notifications-list'
import { NotificationsEmptyState } from './empty-state'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Alertes · Paroisse Nîmes Sud-Ouest',
  description: 'Centre de notifications : annonces, événements, messages et activité paroissiale.',
  robots: { index: false, follow: false },
}

interface PageProps {
  searchParams: Promise<{ filter?: string }>
}

const PAGE_SIZE = 50

function encodeCursor(createdAt: string, id: number): string {
  return Buffer.from(`${createdAt}::${String(id)}`).toString('base64url')
}

export default async function NotificationsPage({ searchParams }: PageProps) {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/connexion?next=/notifications')
  }

  const params = await searchParams
  const filter: 'all' | 'unread' = params.filter === 'unread' ? 'unread' : 'all'

  const payload = await getPayload({ config })
  const { items, totalCount, unreadCount } = await listNotifications(payload, {
    userId: user.id,
    limit: PAGE_SIZE,
    filter,
    cursor: null,
  })

  const last = items.at(-1)
  const initialNextCursor =
    items.length === PAGE_SIZE && last ? encodeCursor(last.createdAt, last.id) : null

  // Server Action — mark all read
  async function markAllReadAction() {
    'use server'
    const currentUser = await getCurrentUser()
    if (!currentUser) return
    const pl = await getPayload({ config })
    await markAllNotificationsRead(pl, currentUser.id)
    revalidatePath('/notifications')
  }

  return (
    <>
      {/* AppBar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 12px 12px',
          minHeight: 48,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              lineHeight: 1.15,
              color: 'var(--c-text)',
              margin: 0,
            }}
          >
            Alertes
          </h1>
          <div style={{ fontSize: 13, color: 'var(--c-text-muted)', marginTop: 2 }}>
            {unreadCount > 0
              ? `${String(unreadCount)} nouvelle${unreadCount > 1 ? 's' : ''}`
              : 'Notifications de vos paroisses'}
          </div>
        </div>
        {unreadCount > 0 ? (
          <form action={markAllReadAction}>
            <button
              type="submit"
              style={{
                fontSize: 12,
                color: 'var(--c-secondary)',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '4px 0',
              }}
            >
              Tout lu
            </button>
          </form>
        ) : null}
      </div>

      {items.length === 0 && filter === 'all' ? (
        <NotificationsEmptyState />
      ) : (
        <NotificationsList
          userId={String(user.id)}
          initialItems={items}
          initialUnreadCount={Math.min(unreadCount, 99)}
          initialTotalCount={totalCount}
          initialNextCursor={initialNextCursor}
          initialFilter={filter}
        />
      )}
    </>
  )
}
