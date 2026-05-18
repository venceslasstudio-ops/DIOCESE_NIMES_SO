'use client'

import { useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'
import { IconSearch } from '@/components/design-system/primitives'
import { ConversationItem } from '@/components/messagerie/conversation-item'
import { ConversationSkeleton } from '@/components/messagerie/conversation-skeleton'
import { InboxEmpty } from '@/components/messagerie/inbox-empty'
import { getProfilInterlocuteurs } from '@/app/actions/get-profil-interlocuteur'

export const dynamic = 'force-dynamic'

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
  photoSaintSlug?: string | null
}

export default function MessageriePage() {
  const [conversations, setConversations] = useState<Conversation[] | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [profiles, setProfiles] = useState<Record<string, Profile>>({})
  const [search, setSearch] = useState('')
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
          console.warn('[messagerie.realtime] Realtime subscription error', err)
        }
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [currentUserId, supabase])

  // Loading state
  if (conversations === null) {
    return (
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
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
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.2, margin: 0 }}>
              Messagerie
            </h1>
          </div>
          <IconSearch size={20} color="var(--c-text-muted)" />
        </div>
        <ConversationSkeleton />
      </div>
    )
  }

  const totalConversations = conversations.length
  const filtered = search.trim()
    ? conversations.filter((c) => {
        const otherId =
          c.participant_1_id === currentUserId ? c.participant_2_id : c.participant_1_id
        const name = profiles[otherId]?.nom ?? ''
        const preview = c.last_message_preview ?? ''
        const q = search.toLowerCase()
        return name.toLowerCase().includes(q) || preview.toLowerCase().includes(q)
      })
    : conversations

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', paddingBottom: 90 }}>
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
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.2, margin: 0 }}>Messagerie</h1>
          <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
            {totalConversations === 0
              ? 'Aucune conversation'
              : totalConversations === 1
                ? '1 conversation'
                : `${totalConversations} conversations`}
          </div>
        </div>
        <IconSearch size={20} color="var(--c-text-muted)" />
      </div>

      {/* Search bar */}
      <div style={{ padding: '6px 16px 0' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 14px',
            borderRadius: 'var(--r-3)',
            background: 'var(--c-neutral-100)',
          }}
        >
          <IconSearch size={16} color="var(--c-text-muted)" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
            }}
            placeholder="Rechercher"
            aria-label="Rechercher une conversation"
            style={{
              flex: 1,
              fontSize: 13.5,
              color: search ? 'var(--c-text)' : 'var(--c-text-muted)',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <InboxEmpty />
      ) : (
        <div style={{ padding: '6px 0' }}>
          {filtered.map((c) => {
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
      )}
    </div>
  )
}
