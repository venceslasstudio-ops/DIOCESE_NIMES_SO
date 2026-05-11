'use client'

import Link from 'next/link'
import { useCallback } from 'react'

import type { Notification } from '@/payload-types'
import { formatRelativeTime } from '@/lib/utils/format-relative-time'

type NotificationType = Notification['type']

const TYPE_ICONS: Record<NotificationType, string> = {
  annonce: '📢',
  homelie: '🎙️',
  evenement: '📅',
  mission: '🤝',
  intention: '🙏',
  commentaire: '💬',
  message: '✉️',
  'vie-paroisse': '⛪',
  moderation: '🛡️',
  systeme: '🔔',
}

interface Props {
  notification: Notification
  onRead: (id: number) => void
}

/**
 * Item de notification individuel.
 *
 * - Icône type cohérente
 * - Title + body tronqués
 * - Timestamp relatif
 * - Marque comme lu au clic
 * - a11y : focus ring, aria-label
 */
export function NotificationItem({ notification, onRead }: Props) {
  const isUnread = !notification.read

  const handleClick = useCallback(() => {
    if (isUnread) {
      onRead(notification.id)
    }
  }, [isUnread, notification.id, onRead])

  return (
    <Link
      href={notification.url}
      onClick={handleClick}
      className={[
        'flex items-start gap-3 rounded-lg px-4 py-3 transition-colors',
        'focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:outline-none',
        isUnread
          ? 'bg-[var(--color-accent-primary)]/5 hover:bg-[var(--color-accent-primary)]/10'
          : 'opacity-70 hover:bg-muted/50',
      ].join(' ')}
      aria-label={`${notification.title}${isUnread ? ' — non lu' : ''}`}
    >
      <span className="mt-0.5 flex-shrink-0 text-xl" aria-hidden="true">
        {TYPE_ICONS[notification.type]}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-sm">{notification.title}</p>
        {notification.body ? (
          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--color-text-primary)]/70">
            {notification.body}
          </p>
        ) : null}
        <p className="mt-1 text-xs text-[var(--color-text-primary)]/50">
          {formatRelativeTime(notification.createdAt)}
        </p>
      </div>
      {isUnread ? (
        <span
          className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-[var(--color-accent-primary)]"
          aria-hidden="true"
        />
      ) : null}
    </Link>
  )
}
