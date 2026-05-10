'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { format, isSameDay } from 'date-fns'
import { fr } from 'date-fns/locale'
import { createBrowserClient } from '@/lib/supabase/client'
import { MessageBubble } from '@/components/messagerie/message-bubble'
import { MessageForm } from '@/components/messagerie/message-form'
import { getProfilInterlocuteurs } from '@/app/actions/get-profil-interlocuteur'
import { logger } from '@/lib/logger'

interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  created_at: string
  deleted_at: string | null
  _optimistic?: true
}

const PAGE_SIZE = 50

export default function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>
}) {
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [isParticipant, setIsParticipant] = useState(false)
  const [loading, setLoading] = useState(true)
  const [hasMore, setHasMore] = useState(true)
  const [interlocuteurName, setInterlocuteurName] = useState('Paroissien anonyme')
  const bottomRef = useRef<HTMLDivElement>(null)
  const supabase = createBrowserClient()
  useEffect(() => {
    params
      .then((p) => {
        setConversationId(p.conversationId)
      })
      .catch(() => {
        /* ignore */
      })
  }, [params])

  // Fetch initial data
  useEffect(() => {
    if (!conversationId) return
    let cancelled = false

    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user || cancelled) return
      setCurrentUserId(user.id)

      // Verify participation
      const { data: convRaw } = await supabase
        .from('conversations')
        .select('participant_1_id, participant_2_id, unread_count_1, unread_count_2')
        .eq('id', conversationId)
        .or(`participant_1_id.eq.${user.id},participant_2_id.eq.${user.id}`)
        .maybeSingle()
      const conv: {
        participant_1_id: string
        participant_2_id: string
        unread_count_1: number
        unread_count_2: number
      } | null = convRaw

      /* eslint-disable-next-line @typescript-eslint/no-unnecessary-condition */
      if (!conv || cancelled) {
        setIsParticipant(false)
        setLoading(false)
        return
      }
      setIsParticipant(true)

      // Load interlocutor profile
      const otherId =
        conv.participant_1_id === user.id ? conv.participant_2_id : conv.participant_1_id
      try {
        const profs = await getProfilInterlocuteurs([otherId])
        /* eslint-disable-next-line @typescript-eslint/no-unnecessary-condition */
        if (!cancelled && profs[otherId]) {
          setInterlocuteurName(profs[otherId].nom)
        }
      } catch {
        // ignore
      }

      // Load messages (latest 50)
      const { data: msgsRaw } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE)
      const msgs: Message[] | null = msgsRaw

      /* eslint-disable-next-line @typescript-eslint/no-unnecessary-condition */
      if (!cancelled) {
        setMessages((msgs ?? []).reverse())
        setHasMore((msgs ?? []).length === PAGE_SIZE)
        setLoading(false)
      }

      // Reset unread count
      const isP1 = conv.participant_1_id === user.id
      const unreadField = isP1 ? 'unread_count_1' : 'unread_count_2'
      const currentUnread = isP1 ? conv.unread_count_1 : conv.unread_count_2
      if (currentUnread > 0) {
        await supabase.rpc('increment_unread', {
          conv_id: conversationId,
          field_name: unreadField,
          amount: -currentUnread,
        })
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [conversationId, supabase])

  // Auto-scroll on initial load
  const initialScrollDone = useRef(false)
  useEffect(() => {
    if (!loading && messages.length > 0 && !initialScrollDone.current) {
      initialScrollDone.current = true
      bottomRef.current?.scrollIntoView()
    }
  }, [loading, messages.length])

  // Realtime subscription
  useEffect(() => {
    if (!conversationId || !isParticipant) return

    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message
          setMessages((prev) => {
            // Avoid duplicates
            if (prev.some((m) => m.id === newMsg.id)) return prev
            return [...prev, newMsg]
          })
          setTimeout(() => {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
          }, 50)
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const updated = payload.new as Message
          setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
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
  }, [conversationId, isParticipant, supabase])

  const handleLoadMore = useCallback(async () => {
    if (!conversationId || messages.length === 0) return
    const oldest = messages[0]
    if (!oldest) return
    const { data: olderRaw } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .lt('created_at', oldest.created_at)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE)
    const older = olderRaw as Message[] | null

    if (older && older.length > 0) {
      setMessages((prev) => [...older.reverse(), ...prev])
      setHasMore(older.length === PAGE_SIZE)
    } else {
      setHasMore(false)
    }
  }, [conversationId, messages, supabase])

  const handleOptimisticMessage = useCallback((msg: Message) => {
    setMessages((prev) => [...prev, msg])
    setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 50)
  }, [])

  const handleRemoveOptimistic = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id))
  }, [])

  if (!conversationId || loading) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col" style={{ height: 'calc(100svh - 72px)' }}>
        <div className="border-b px-4 py-3">
          <div className="bg-muted h-5 w-32 rounded" />
        </div>
        <div className="flex-1 space-y-4 p-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
              <div className="bg-muted h-10 w-48 rounded-2xl" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!isParticipant) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-lg font-medium">Accès non autorisé</p>
        <p className="text-muted-foreground mt-2 text-sm">
          Vous n&apos;avez pas accès à cette conversation.
        </p>
        <Link
          href="/messagerie"
          className="text-primary mt-4 inline-flex items-center gap-1 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à l&apos;inbox
        </Link>
      </div>
    )
  }

  // Group messages by day
  const groups: { date: Date; messages: Message[] }[] = []
  for (const msg of messages) {
    const d = new Date(msg.created_at)
    const lastGroup = groups[groups.length - 1]
    if (lastGroup && isSameDay(lastGroup.date, d)) {
      lastGroup.messages.push(msg)
    } else {
      groups.push({ date: d, messages: [msg] })
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col" style={{ height: 'calc(100svh - 72px)' }}>
      {/* Header */}
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <Link
          href="/messagerie"
          className="text-muted-foreground hover:text-foreground inline-flex items-center transition-colors"
          aria-label="Retour à l'inbox"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <span className="text-foreground text-sm font-medium">{interlocuteurName}</span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {hasMore ? (
          <button
            onClick={() => void handleLoadMore()}
            className="text-muted-foreground hover:text-foreground mx-auto mb-4 block text-xs font-medium transition-colors"
          >
            Charger plus
          </button>
        ) : null}

        {groups.map((group, gi) => (
          <div key={gi}>
            <div className="my-4 flex items-center justify-center">
              <span className="bg-muted text-muted-foreground rounded-full px-3 py-1 text-[10px] font-medium">
                {format(group.date, 'dd MMMM yyyy', { locale: fr })}
              </span>
            </div>
            <div className="space-y-3">
              {group.messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} isMe={msg.sender_id === currentUserId} />
              ))}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Form */}
      {currentUserId ? (
        <MessageForm
          conversationId={conversationId}
          onOptimisticMessage={handleOptimisticMessage}
          onRemoveOptimistic={handleRemoveOptimistic}
          currentUserId={currentUserId}
        />
      ) : null}
    </div>
  )
}
