'use client'

import { useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'
import { ConversationItem } from '@/components/messagerie/conversation-item'
import { ConversationSkeleton } from '@/components/messagerie/conversation-skeleton'
import { InboxEmpty } from '@/components/messagerie/inbox-empty'
import { getProfilInterlocuteurs } from '@/app/actions/get-profil-interlocuteur'
import { logger } from '@/lib/logger'

interface Conversation {
  id: string
  participant_1_id: string
  participant_2_id: string
  last_message_at: string
  last_message_preview: string | null
  unread_count_1: number
  unread_count_2: number
}

interface Profile {
  nom: string
  photoUrl?: string | null
}

export default function MessageriePage() {
  const [conversations, setConversations] = useState<Conversation[] | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [profiles, setProfiles] = useState<Record<string, Profile>>({})
  const supabase = createBrowserClient()

  // Fetch initial conversations and current user
  useEffect(() => {
    let cancelled = false

    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user || cancelled) return
      setCurrentUserId(user.id)

      const { data } = (await supabase
        .from('conversations')
        .select('*')
        .or(`participant_1_id.eq.${user.id},participant_2_id.eq.${user.id}`)
        .order('last_message_at', { ascending: false })) as { data: Conversation[] | null }

      // cancelled peut être true si le composant est démonté pendant le chargement
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (cancelled) return
      setConversations(data ?? [])

      // Load interlocutor profiles
      const interlocutorIds = new Set<string>()
      for (const c of data ?? []) {
        const other = c.participant_1_id === user.id ? c.participant_2_id : c.participant_1_id
        interlocutorIds.add(other)
      }
      if (interlocutorIds.size > 0) {
        try {
          const profs = await getProfilInterlocuteurs(Array.from(interlocutorIds))
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
          if (!cancelled) setProfiles(profs)
        } catch {
          // ignore
        }
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [supabase])

  // Realtime subscription
  useEffect(() => {
    if (!currentUserId) return

    const channel = supabase
      .channel(`inbox:${currentUserId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `participant_1_id=eq.${currentUserId}`,
        },
        (payload) => {
          if (payload.eventType === 'UPDATE') {
            setConversations((prev) => {
              if (!prev) return prev
              const updated = payload.new as Conversation
              return prev
                .map((c) => (c.id === updated.id ? updated : c))
                .sort(
                  (a, b) =>
                    new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime(),
                )
            })
          } else if (payload.eventType === 'INSERT') {
            setConversations((prev) => {
              const inserted = payload.new as Conversation
              if (prev?.some((c) => c.id === inserted.id)) return prev
              return [...(prev ?? []), inserted].sort(
                (a, b) =>
                  new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime(),
              )
            })
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `participant_2_id=eq.${currentUserId}`,
        },
        (payload) => {
          if (payload.eventType === 'UPDATE') {
            setConversations((prev) => {
              if (!prev) return prev
              const updated = payload.new as Conversation
              return prev
                .map((c) => (c.id === updated.id ? updated : c))
                .sort(
                  (a, b) =>
                    new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime(),
                )
            })
          } else if (payload.eventType === 'INSERT') {
            setConversations((prev) => {
              const inserted = payload.new as Conversation
              if (prev?.some((c) => c.id === inserted.id)) return prev
              return [...(prev ?? []), inserted].sort(
                (a, b) =>
                  new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime(),
              )
            })
          }
        },
      )
      .subscribe((status, err) => {
        if ((status as string) === 'CHANNEL_ERROR' && err) {
          logger.warn(
            { op: 'messagerie.realtime', error: String(err) },
            'Realtime subscription error',
          )
        }
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [currentUserId, supabase])

  if (conversations === null) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="font-display px-4 py-4 text-xl font-semibold">Messagerie</h1>
        <ConversationSkeleton />
      </div>
    )
  }

  if (conversations.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="font-display px-4 py-4 text-xl font-semibold">Messagerie</h1>
        <InboxEmpty />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display px-4 py-4 text-xl font-semibold">Messagerie</h1>
      <div className="border-t">
        {conversations.map((c) => {
          const otherId =
            c.participant_1_id === currentUserId ? c.participant_2_id : c.participant_1_id
          return (
            <ConversationItem
              key={c.id}
              conversation={c}
              currentUserId={currentUserId ?? ''}
              interlocuteur={profiles[otherId]}
            />
          )
        })}
      </div>
    </div>
  )
}
