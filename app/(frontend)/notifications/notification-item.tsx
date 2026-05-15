'use client'

import Link from 'next/link'
import { useCallback } from 'react'

import { I, ChevDown, HandHeart } from '@/components/design-system/primitives'
import type { Notification } from '@/payload-types'
import { formatRelativeTime } from '@/lib/utils/format-relative-time'

type NotificationType = Notification['type']

// Map notification type to icon component + color
function getTypeConfig(
  type: NotificationType,
  paroisseColor: string,
): { Icon: React.ComponentType<{ size?: number }> | null; color: string } {
  switch (type) {
    case 'annonce':
      return { Icon: I.mega, color: paroisseColor }
    case 'homelie':
      return { Icon: I.headphones, color: paroisseColor }
    case 'mission':
      return { Icon: HandHeart, color: paroisseColor }
    case 'message':
      return { Icon: I.chatBubble, color: 'var(--c-violet)' }
    case 'intention':
      return { Icon: I.candle, color: 'var(--c-or)' }
    case 'evenement':
      return { Icon: I.calendar, color: paroisseColor }
    case 'vie-paroisse':
      return { Icon: I.calendar, color: paroisseColor }
    case 'systeme':
      return { Icon: I.verified, color: 'var(--c-secondary)' }
    case 'moderation':
      return { Icon: I.shield, color: 'var(--c-secondary)' }
    case 'commentaire':
      return { Icon: I.chatBubble, color: paroisseColor }
    default:
      return { Icon: I.bell, color: 'var(--c-text-muted)' }
  }
}

function getParoisseColor(meta: Record<string, unknown> | null | undefined): string {
  const slug =
    meta && typeof meta === 'object' && typeof meta.paroisseSlug === 'string'
      ? meta.paroisseSlug
      : ''
  switch (slug) {
    case 'bethleem':
      return 'var(--p-bethleem)'
    case 'nde':
    case 'notre-dame-des-enfants':
      return 'var(--p-nde)'
    case 'caissargues':
      return 'var(--p-caissargues)'
    case 'saint-pierre':
    case 'stpierre':
      return 'var(--p-stpierre)'
    case 'saint-cesaire':
    case 'stcesaire':
      return 'var(--p-stcesaire)'
    default:
      return 'var(--c-secondary)'
  }
}

interface Props {
  notification: Notification
  onRead: (id: number) => void
  /** When set, show the "Voir les N annonces" group expand button */
  groupCount?: number
  onExpandGroup?: () => void
}

/**
 * NotifItem — matches ScreenNotifications in design canvas pixel-perfect.
 */
export function NotificationItem({ notification, onRead, groupCount, onExpandGroup }: Props) {
  const isUnread = !notification.read

  const handleClick = useCallback(() => {
    if (isUnread) {
      onRead(notification.id)
    }
  }, [isUnread, notification.id, onRead])

  const paroisseColor = getParoisseColor(
    notification.meta as Record<string, unknown> | null | undefined,
  )
  const { Icon, color } = getTypeConfig(notification.type, paroisseColor)
  const relTime = formatRelativeTime(notification.createdAt)

  return (
    <Link
      href={notification.url}
      onClick={handleClick}
      style={{
        display: 'flex',
        gap: 12,
        padding: '12px 16px',
        background: isUnread ? 'rgba(122,158,126,0.06)' : 'transparent',
        borderBottom: '1px solid var(--c-divider)',
        position: 'relative',
        textDecoration: 'none',
        color: 'inherit',
      }}
      aria-label={`${notification.title}${isUnread ? ' — non lu' : ''}`}
    >
      {/* Unread dot */}
      {isUnread ? (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 6,
            top: '50%',
            width: 5,
            height: 5,
            borderRadius: 3,
            background: 'var(--c-secondary)',
            transform: 'translateY(-50%)',
          }}
        />
      ) : null}

      {/* Icon */}
      {Icon ? (
        <div
          aria-hidden="true"
          style={{
            width: 38,
            height: 38,
            borderRadius: 'var(--r-2)',
            background: `color-mix(in srgb, ${color} 14%, transparent)`,
            color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Icon size={20} />
        </div>
      ) : null}

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: isUnread ? 600 : 500, color: 'var(--c-text)' }}>
          {notification.title}
        </div>
        {notification.body ? (
          <div
            style={{
              fontSize: 12.5,
              color: 'var(--c-text-muted)',
              marginTop: 2,
              lineHeight: 1.4,
              opacity: isUnread ? 1 : 0.8,
            }}
          >
            {notification.body}
          </div>
        ) : null}

        {/* Group expand button */}
        {groupCount && groupCount > 1 ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onExpandGroup?.()
            }}
            style={{
              marginTop: 6,
              fontSize: 11.5,
              color: 'var(--c-secondary)',
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            Voir les {groupCount} annonces <ChevDown size={11} />
          </button>
        ) : null}
      </div>

      {/* Timestamp */}
      <span
        style={{
          fontSize: 11,
          color: 'var(--c-text-faint)',
          flexShrink: 0,
          alignSelf: 'flex-start',
          marginTop: 2,
        }}
      >
        {relTime}
      </span>
    </Link>
  )
}
