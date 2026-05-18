'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import Link from 'next/link'
import { format, isSameDay } from 'date-fns'
import { fr } from 'date-fns/locale'
import { createBrowserClient } from '@/lib/supabase/client'
import {
  Avatar,
  ChevLeft,
  IconPhone,
  IconKebab,
  IconBan,
  IconFlag,
  IconWarning,
} from '@/components/design-system/primitives'
import { MessageBubble } from '@/components/messagerie/message-bubble'
import { MessageForm } from '@/components/messagerie/message-form'
import { getProfilInterlocuteurs } from '@/app/actions/get-profil-interlocuteur'
import { bloquerUtilisateur } from '@/app/actions/bloquer-utilisateur'
import { debloquerUtilisateur } from '@/app/actions/debloquer-utilisateur'
import { toast } from 'sonner'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

export const dynamic = 'force-dynamic'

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

export default function ConversationPage({ params }: { params: { conversationId: string } }) {
  const conversationId = params.conversationId
  const [messages, setMessages] = useState<Message[]>([])
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [isParticipant, setIsParticipant] = useState(false)
  const [loading, setLoading] = useState(true)
  const [hasMore, setHasMore] = useState(true)
  const [interlocuteurName, setInterlocuteurName] = useState('Paroissien anonyme')
  const [interlocuteurId, setInterlocuteurId] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState(false)
  const [blockedBy, setBlockedBy] = useState<string | null>(null)
  const [isBlocking, setIsBlocking] = useState(false)
  const [blockDialogOpen, setBlockDialogOpen] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const supabase = createBrowserClient()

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
        .select('participant_1_id, participant_2_id, unread_count_1, unread_count_2, blocked_by')
        .eq('id', conversationId)
        .or(`participant_1_id.eq.${user.id},participant_2_id.eq.${user.id}`)
        .maybeSingle()
      const conv: {
        participant_1_id: string
        participant_2_id: string
        unread_count_1: number
        unread_count_2: number
        blocked_by: string | null
      } | null = convRaw

      /* eslint-disable-next-line @typescript-eslint/no-unnecessary-condition */
      if (!conv || cancelled) {
        setIsParticipant(false)
        setLoading(false)
        return
      }
      setIsParticipant(true)
      setBlockedBy(conv.blocked_by)

      // Load interlocutor profile
      const otherId =
        conv.participant_1_id === user.id ? conv.participant_2_id : conv.participant_1_id
      setInterlocuteurId(otherId)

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

  // Presence subscription (interlocuteur online status)
  useEffect(() => {
    if (!interlocuteurId || !currentUserId) return

    const presenceChannel = supabase.channel(`presence:${conversationId}`, {
      config: { presence: { key: currentUserId } },
    })

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState<{ user_id: string }>()
        const online = Object.values(state).some((presences) =>
          presences.some((p) => p.user_id === interlocuteurId),
        )
        setIsOnline(online)
      })
      .subscribe((status) => {
        if ((status as string) === 'SUBSCRIBED') {
          void presenceChannel.track({ user_id: currentUserId })
        }
      })

    return () => {
      void supabase.removeChannel(presenceChannel)
    }
  }, [interlocuteurId, currentUserId, conversationId, supabase])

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
          console.warn('[messagerie.realtime] Realtime subscription error', err)
        }
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [conversationId, isParticipant, supabase])

  const [loadingMore, setLoadingMore] = useState(false)

  const handleLoadMore = useCallback(async () => {
    if (!conversationId || messages.length === 0 || loadingMore) return
    const oldest = messages[0]
    if (!oldest) return
    setLoadingMore(true)
    try {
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
    } finally {
      setLoadingMore(false)
    }
  }, [conversationId, messages, supabase, loadingMore])

  const handleOptimisticMessage = useCallback((msg: Message) => {
    setMessages((prev) => [...prev, msg])
    setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 50)
  }, [])

  const handleRemoveOptimistic = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const handleUnblock = useCallback(() => {
    const run = async (): Promise<void> => {
      setIsBlocking(true)
      try {
        const result = await debloquerUtilisateur({ conversationId })
        if (result.success) {
          toast.success('Utilisateur débloqué.')
          setBlockedBy(null)
        } else {
          toast.error(result.error)
        }
      } finally {
        setIsBlocking(false)
      }
    }
    run().catch(() => {
      /* ignore */
    })
  }, [conversationId])

  const handleBlock = useCallback(() => {
    const run = async (): Promise<void> => {
      setIsBlocking(true)
      try {
        await bloquerUtilisateur({ conversationId })
      } catch (err) {
        // redirect() throw NEXT_REDIRECT ; tout autre erreur est un vrai problème
        const message = err instanceof Error ? err.message : String(err)
        if (!message.includes('NEXT_REDIRECT')) {
          toast.error(message || 'Impossible de bloquer cet utilisateur.')
        }
      } finally {
        setIsBlocking(false)
        setBlockDialogOpen(false)
      }
    }
    run().catch(() => {
      /* ignore */
    })
  }, [conversationId])

  // Loading skeleton
  if (!conversationId || loading) {
    return (
      <div
        style={{
          maxWidth: 640,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          height: 'calc(100svh - 72px)',
        }}
      >
        <h1 className="sr-only">Conversation</h1>
        {/* Header skeleton */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 12px 12px',
            borderBottom: '1px solid var(--c-divider)',
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              background: 'var(--c-neutral-100)',
            }}
          />
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'var(--c-neutral-100)',
            }}
          />
          <div style={{ flex: 1 }}>
            <div
              style={{
                height: 13,
                width: 120,
                borderRadius: 6,
                background: 'var(--c-neutral-100)',
                marginBottom: 6,
              }}
            />
            <div
              style={{ height: 11, width: 80, borderRadius: 6, background: 'var(--c-neutral-100)' }}
            />
          </div>
        </div>
        {/* Bubble skeletons */}
        <div style={{ flex: 1, padding: '16px 12px', overflow: 'hidden' }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                justifyContent: i % 2 === 0 ? 'flex-start' : 'flex-end',
                marginBottom: 8,
              }}
            >
              <div
                style={{
                  height: 40,
                  width: 160,
                  borderRadius: 18,
                  background: 'var(--c-neutral-100)',
                }}
              />
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Not authorized
  if (!isParticipant) {
    return (
      <div
        style={{
          maxWidth: 640,
          margin: '0 auto',
          padding: '48px 16px',
          textAlign: 'center',
        }}
      >
        <h1 className="sr-only">Conversation</h1>
        <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--c-text)', margin: 0 }}>
          Accès non autorisé
        </p>
        <p style={{ fontSize: 13, color: 'var(--c-text-muted)', marginTop: 8 }}>
          Vous n&apos;avez pas accès à cette conversation.
        </p>
        <Link
          href="/messagerie"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            marginTop: 16,
            fontSize: 13,
            color: 'var(--c-secondary)',
            fontWeight: 500,
            textDecoration: 'none',
          }}
        >
          <ChevLeft size={16} />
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

  // Determine which "me" messages are the last in their sequence (show timestamp)
  const lastMyMessageId =
    [...messages].reverse().find((m) => m.sender_id === currentUserId)?.id ?? null

  return (
    <div
      style={{
        maxWidth: 640,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100svh - 72px)',
      }}
    >
      <h1 className="sr-only">Conversation avec {interlocuteurName}</h1>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 12px 12px',
          borderBottom: '1px solid var(--c-divider)',
          flexShrink: 0,
        }}
      >
        {/* Back button */}
        <Link
          href="/messagerie"
          aria-label="Retour à l'inbox"
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--c-text)',
            flexShrink: 0,
            textDecoration: 'none',
          }}
        >
          <ChevLeft size={20} />
        </Link>

        {/* Interlocuteur avatar */}
        <Avatar name={interlocuteurName} size={36} color="var(--c-secondary)" />

        {/* Name + presence meta */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--c-text)', lineHeight: 1.2 }}>
            {interlocuteurName}
          </div>
          <div style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>
            {isOnline ? 'en ligne' : 'hors ligne'}
          </div>
        </div>

        {/* Phone action */}
        <button
          aria-label="Lancer un appel"
          style={{
            background: 'transparent',
            border: 'none',
            padding: 4,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--c-text-muted)',
          }}
        >
          <IconPhone size={20} />
        </button>

        {/* Kebab menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label="Options de la conversation"
              style={{
                background: 'transparent',
                border: 'none',
                padding: 4,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--c-text-muted)',
              }}
            >
              <IconKebab size={20} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {blockedBy && blockedBy === currentUserId ? (
              <DropdownMenuItem onSelect={handleUnblock} disabled={isBlocking}>
                <IconBan size={14} style={{ marginRight: 8 }} />
                Débloquer cet utilisateur
              </DropdownMenuItem>
            ) : (
              <>
                <DropdownMenuItem
                  onSelect={() => {
                    setBlockDialogOpen(true)
                  }}
                  disabled={isBlocking || !!blockedBy}
                >
                  <IconBan size={14} style={{ marginRight: 8, color: 'var(--c-urgent)' }} />
                  Bloquer cet utilisateur
                </DropdownMenuItem>
                <DropdownMenuItem disabled>
                  <IconFlag size={14} style={{ marginRight: 8 }} />
                  Signaler
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Dialog confirmation blocage */}
      {blockDialogOpen ? (
        <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <IconWarning size={20} color="var(--c-urgent)" />
                Bloquer cet utilisateur ?
              </DialogTitle>
              <DialogDescription>
                Il ne pourra plus vous envoyer de message. Vous pourrez le débloquer depuis vos
                paramètres.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setBlockDialogOpen(false)
                }}
                disabled={isBlocking}
              >
                Annuler
              </Button>
              <Button variant="destructive" onClick={handleBlock} disabled={isBlocking}>
                {isBlocking ? 'Blocage…' : 'Bloquer'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}

      {/* Block banner */}
      {blockedBy && blockedBy === currentUserId ? (
        <div
          style={{
            background: 'rgba(184,59,59,0.08)',
            borderBottom: '1px solid rgba(184,59,59,0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 16px',
            fontSize: 12,
          }}
        >
          <span style={{ color: 'var(--c-urgent)' }}>
            Vous avez bloqué cet utilisateur. Il ne peut plus vous répondre.
          </span>
          <button
            onClick={handleUnblock}
            disabled={isBlocking}
            style={{
              marginLeft: 8,
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--c-secondary)',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              textDecoration: 'underline',
              textUnderlineOffset: 2,
            }}
          >
            Débloquer
          </button>
        </div>
      ) : blockedBy && blockedBy !== currentUserId ? (
        <div
          style={{
            background: 'var(--c-neutral-100)',
            borderBottom: '1px solid var(--c-divider)',
            padding: '8px 16px',
            fontSize: 12,
            color: 'var(--c-text-muted)',
          }}
        >
          Vous avez été bloqué par cet utilisateur.
        </div>
      ) : null}

      {/* Messages zone */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 12px',
          background: 'var(--c-bg)',
        }}
      >
        {hasMore ? (
          <button
            onClick={() => void handleLoadMore()}
            disabled={loadingMore}
            style={{
              display: 'block',
              margin: '0 auto 16px',
              fontSize: 12,
              color: 'var(--c-text-muted)',
              background: 'transparent',
              border: 'none',
              cursor: loadingMore ? 'default' : 'pointer',
              opacity: loadingMore ? 0.5 : 1,
            }}
          >
            {loadingMore ? 'Chargement…' : 'Charger plus'}
          </button>
        ) : null}

        {groups.map((group, gi) => (
          <div key={gi}>
            {/* Date separator */}
            <div
              style={{
                textAlign: 'center',
                fontSize: 11,
                color: 'var(--c-text-faint)',
                margin: '8px 0 16px',
              }}
            >
              {format(group.date, 'dd MMM · HH:mm', { locale: fr })}
            </div>

            {group.messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isMe={msg.sender_id === currentUserId}
                interlocuteurName={interlocuteurName}
                showTimestamp={msg.id === lastMyMessageId ? msg._optimistic !== true : false}
              />
            ))}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      {currentUserId && !blockedBy ? (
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
