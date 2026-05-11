import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { listNotifications } from '@/lib/notifications/queries'
import { NotificationsList } from './notifications-list'
import { NotificationsEmptyState } from './empty-state'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Notifications · Paroisse Nîmes Sud-Ouest',
  description:
    'Centre de notifications : annonces, événements, messages et activité paroissiale.',
  robots: { index: false, follow: false },
}

interface PageProps {
  searchParams: Promise<{ filter?: string }>
}

const PAGE_SIZE = 20

function encodeCursor(createdAt: string, id: number): string {
  return Buffer.from(`${createdAt}::${String(id)}`).toString('base64url')
}

export default async function NotificationsPage({ searchParams }: PageProps) {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/login?redirect=/notifications')
  }

  const params = await searchParams
  const filter: 'all' | 'unread' = params.filter === 'unread' ? 'unread' : 'all'

  const payload = await getPayload({ config })
  const { items, unreadCount } = await listNotifications(payload, {
    userId: user.id,
    limit: PAGE_SIZE,
    filter,
    cursor: null,
  })

  const last = items.at(-1)
  const initialNextCursor =
    items.length === PAGE_SIZE && last ? encodeCursor(last.createdAt, last.id) : null

  return (
    <section className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text-primary)]">
        Notifications
      </h1>
      {items.length === 0 && filter === 'all' ? (
        <NotificationsEmptyState />
      ) : (
        <NotificationsList
          userId={String(user.id)}
          initialItems={items}
          initialUnreadCount={Math.min(unreadCount, 99)}
          initialNextCursor={initialNextCursor}
          initialFilter={filter}
        />
      )}
    </section>
  )
}
