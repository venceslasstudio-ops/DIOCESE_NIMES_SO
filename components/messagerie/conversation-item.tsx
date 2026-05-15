'use client'

import Link from 'next/link'

import { Avatar } from '@/components/design-system/primitives'

interface ConversationItemProps {
  conversation: {
    id: string
    participant_1_id: string
    participant_2_id: string
    last_message_at: string
    last_message_preview: string | null
    unread_count_1: number
    unread_count_2: number
  }
  currentUserId: string
  interlocuteur?: { nom: string; photoUrl?: string | null; photoSaintSlug?: string | null }
  paroisseColor?: string
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  }
  if (diffDays === 1) return 'hier'
  if (diffDays < 7) {
    const days = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']
    return days[date.getDay()] ?? 'hier'
  }
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

export function ConversationItem({
  conversation,
  currentUserId,
  interlocuteur,
  paroisseColor = 'var(--c-secondary)',
}: ConversationItemProps) {
  const isParticipant1 = conversation.participant_1_id === currentUserId
  const unreadCount = isParticipant1 ? conversation.unread_count_1 : conversation.unread_count_2
  const interlocuteurName = interlocuteur?.nom ?? 'Paroissien anonyme'
  const hasUnread = unreadCount > 0

  return (
    <Link
      href={`/messagerie/${conversation.id}`}
      style={{
        display: 'flex',
        gap: 12,
        padding: '12px 16px',
        background: hasUnread ? 'rgba(122,158,126,0.06)' : 'transparent',
        borderBottom: '1px solid var(--c-divider)',
        alignItems: 'flex-start',
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      {/* Avatar with paroisse dot */}
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <Avatar name={interlocuteurName} size={42} />
        <span
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: 12,
            height: 12,
            borderRadius: 6,
            background: paroisseColor,
            border: '2px solid var(--c-bg)',
          }}
        />
      </div>

      {/* Right block */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 14, fontWeight: hasUnread ? 700 : 600, color: 'var(--c-text)' }}>
            {interlocuteurName}
          </span>
          <span
            style={{
              fontSize: 11,
              color: hasUnread ? 'var(--c-secondary)' : 'var(--c-text-faint)',
              fontWeight: hasUnread ? 600 : 400,
              flexShrink: 0,
              marginLeft: 8,
            }}
          >
            {formatTimestamp(conversation.last_message_at)}
          </span>
        </div>
        <div
          style={{
            fontSize: 13,
            color: hasUnread ? 'var(--c-text)' : 'var(--c-text-muted)',
            fontWeight: hasUnread ? 500 : 400,
            lineHeight: 1.4,
            marginTop: 2,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {conversation.last_message_preview ?? 'Nouvelle conversation'}
        </div>
      </div>

      {/* Unread badge */}
      {hasUnread ? (
        <span
          style={{
            width: 18,
            height: 18,
            borderRadius: 9,
            background: 'var(--c-secondary)',
            color: '#fff',
            fontSize: 10.5,
            fontWeight: 600,
            lineHeight: '18px',
            textAlign: 'center',
            flexShrink: 0,
            alignSelf: 'center',
          }}
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      ) : null}
    </Link>
  )
}
