'use client'

import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'

import { Badge } from '@/components/ui/badge'
import { UserAvatar } from '@/components/user/user-avatar'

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
}

export function ConversationItem({
  conversation,
  currentUserId,
  interlocuteur,
}: ConversationItemProps) {
  const isParticipant1 = conversation.participant_1_id === currentUserId
  const unreadCount = isParticipant1 ? conversation.unread_count_1 : conversation.unread_count_2
  const interlocuteurName = interlocuteur?.nom ?? 'Paroissien anonyme'

  return (
    <Link
      href={`/messagerie/${conversation.id}`}
      className="hover:bg-muted/50 flex items-center gap-3 border-b px-4 py-3 transition-colors"
    >
      <UserAvatar
        user={{
          nom: interlocuteurName,
          photoUrl: interlocuteur?.photoUrl ?? null,
          photoSaintSlug: interlocuteur?.photoSaintSlug ?? null,
        }}
        size="sm"
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-foreground truncate text-sm font-medium">{interlocuteurName}</span>
          <span className="text-muted-foreground shrink-0 text-xs">
            {formatDistanceToNow(new Date(conversation.last_message_at), {
              addSuffix: false,
              locale: fr,
            })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-muted-foreground truncate text-sm">
            {conversation.last_message_preview ?? 'Nouvelle conversation'}
          </p>
          {unreadCount > 0 ? (
            <Badge variant="default" className="shrink-0 px-1.5 py-0 text-xs">
              {unreadCount}
            </Badge>
          ) : null}
        </div>
      </div>
    </Link>
  )
}
