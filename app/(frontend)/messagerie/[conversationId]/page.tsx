'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import Link from 'next/link'
import { ArrowLeft, Ban, MoreVertical, ShieldOff, AlertTriangle } from 'lucide-react'
import { format, isSameDay } from 'date-fns'
import { fr } from 'date-fns/locale'
import { createBrowserClient } from '@/lib/supabase/client'
import { MessageBubble } from '@/components/messagerie/message-bubble'
import { MessageForm } from '@/components/messagerie/message-form'
import { getProfilInterlocuteurs } from '@/app/actions/get-profil-interlocuteur'
import { bloquerUtilisateur } from '@/app/actions/bloquer-utilisateur'
import { debloquerUtilisateur } from '@/app/actions/debloquer-utilisateur'
import { logger } from '@/lib/logger'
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
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex items-center gap-3">
          <Link
            href="/messagerie"
            className="text-muted-foreground hover:text-foreground inline-flex items-center transition-colors"
            aria-label="Retour à l'inbox"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <span className="text-foreground text-sm font-medium">{interlocuteurName}</span>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label="Options de la conversation"
              className="text-muted-foreground hover:text-foreground inline-flex items-center rounded-full p-1 transition-colors"
            >
              <MoreVertical className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {blockedBy && blockedBy === currentUserId ? (
              <DropdownMenuItem onSelect={handleUnblock} disabled={isBlocking}>
                <ShieldOff size={14} className="mr-2" />
                Débloquer cet utilisateur
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onSelect={() => {
                  setBlockDialogOpen(true)
                }}
                disabled={isBlocking || !!blockedBy}
              >
                <Ban size={14} className="text-destructive mr-2" />
                Bloquer cet utilisateur
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Dialog confirmation blocage */}
      {blockDialogOpen ? (
        <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="text-destructive h-5 w-5" />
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
        <div className="bg-destructive/10 border-destructive/20 flex items-center justify-between border-y px-4 py-2 text-xs">
          <span className="text-destructive">
            Vous avez bloqué cet utilisateur. Il ne peut plus vous répondre.
          </span>
          <button
            onClick={handleUnblock}
            disabled={isBlocking}
            className="text-primary ml-2 text-xs font-medium underline underline-offset-2"
          >
            Débloquer
          </button>
        </div>
      ) : blockedBy && blockedBy !== currentUserId ? (
        <div className="bg-muted text-muted-foreground border-y px-4 py-2 text-xs">
          Vous avez été bloqué par cet utilisateur.
        </div>
      ) : null}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {hasMore ? (
          <button
            onClick={() => void handleLoadMore()}
            disabled={loadingMore}
            className="text-muted-foreground hover:text-foreground mx-auto mb-4 block text-xs font-medium transition-colors disabled:opacity-50"
          >
            {loadingMore ? 'Chargement…' : 'Charger plus'}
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
