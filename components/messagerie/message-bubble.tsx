'use client'

import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'

interface MessageBubbleProps {
  message: {
    id: string
    sender_id: string
    content: string
    created_at: string
    deleted_at: string | null
  }
  isMe: boolean
}

export function MessageBubble({ message, isMe }: MessageBubbleProps) {
  if (message.deleted_at) {
    return (
      <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
        <div className="bg-muted text-muted-foreground max-w-[80%] rounded-2xl px-4 py-2 text-sm italic">
          Message retiré
        </div>
      </div>
    )
  }

  return (
    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
      <div
        data-sensitive
        className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
          isMe
            ? 'bg-primary text-primary-foreground rounded-br-sm'
            : 'bg-muted text-foreground rounded-bl-sm'
        }`}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>
        <span
          className={`mt-1 block text-[10px] ${isMe ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}
        >
          {formatDistanceToNow(new Date(message.created_at), {
            addSuffix: false,
            locale: fr,
          })}
        </span>
      </div>
    </div>
  )
}
