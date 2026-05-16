'use client'

import { Avatar, IconCheck } from '@/components/design-system/primitives'

interface MessageBubbleProps {
  message: {
    id: string
    sender_id: string
    content: string
    created_at: string
    deleted_at: string | null
    _optimistic?: true
  }
  isMe: boolean
  interlocuteurName?: string
  /** Show delivered timestamp + check icon */
  showTimestamp?: boolean
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

export function MessageBubble({
  message,
  isMe,
  interlocuteurName = 'P',
  showTimestamp = false,
}: MessageBubbleProps) {
  if (message.deleted_at) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: isMe ? 'flex-end' : 'flex-start',
          marginBottom: 6,
        }}
      >
        <div
          style={{
            maxWidth: '72%',
            padding: '8px 12px',
            borderRadius: 18,
            background: 'var(--c-neutral-100)',
            color: 'var(--c-text-muted)',
            fontSize: 13.5,
            lineHeight: 1.4,
            fontStyle: 'italic',
          }}
        >
          Message retiré
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: isMe ? 'flex-end' : 'flex-start',
        marginBottom: 6,
        gap: 6,
        alignItems: 'flex-end',
      }}
    >
      {isMe ? null : <Avatar name={interlocuteurName} size={26} color="var(--c-secondary)" />}
      <div
        data-sensitive
        style={{
          maxWidth: '72%',
          padding: '8px 12px',
          borderRadius: 18,
          background: isMe ? 'var(--c-secondary)' : 'var(--c-surface)',
          color: isMe ? '#fff' : 'var(--c-text)',
          border: isMe ? 'none' : '1px solid var(--c-border)',
          fontSize: 13.5,
          lineHeight: 1.4,
          borderBottomRightRadius: isMe ? 4 : 18,
          borderBottomLeftRadius: isMe ? 18 : 4,
          opacity: message._optimistic ? 0.7 : 1,
        }}
      >
        <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{message.content}</p>
        {isMe && showTimestamp ? (
          <div
            style={{
              fontSize: 10,
              opacity: 0.7,
              marginTop: 4,
              textAlign: 'right',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 3,
              alignItems: 'center',
            }}
          >
            {formatTime(message.created_at)} <IconCheck size={12} />
          </div>
        ) : null}
      </div>
    </div>
  )
}
