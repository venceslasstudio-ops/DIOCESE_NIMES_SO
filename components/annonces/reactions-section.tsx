'use client'

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { toast } from 'sonner'
import type { Session } from '@supabase/supabase-js'

import { createBrowserClient } from '@/lib/supabase/client'
import { trackEvent } from '@/lib/analytics/plausible'

const EMOJIS = ['🕊️', '🙏', '❤️', '✝️'] as const
type Emoji = (typeof EMOJIS)[number]

const EMOJI_NAMES: Record<Emoji, string> = {
  '🕊️': 'colombe',
  '🙏': 'mains jointes',
  '❤️': 'cœur',
  '✝️': 'croix',
}

interface Reaction {
  id: string
  annonce_id: string
  user_id: string
  emoji: string
  created_at: string
}

interface Props {
  annonceId: number
  paroisseSlug?: string
}

export function ReactionsSection({ annonceId, paroisseSlug }: Props) {
  const annonceIdStr = String(annonceId)

  const supabase = useMemo(() => createBrowserClient(), [])

  const [reactions, setReactions] = useState<Reaction[]>([])
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  // Ref to avoid stale closures in async callbacks
  const reactionsRef = useRef<Reaction[]>(reactions)
  reactionsRef.current = reactions

  // Per-emoji in-flight lock (prevents concurrent writes on same emoji while DB call is in progress)
  const pendingLock = useRef<Set<string>>(new Set())

  // Load session + initial reactions in parallel
  useEffect(() => {
    let cancelled = false

    async function init() {
      const [{ data: sessionData }, { data: reactionsData }] = await Promise.all([
        supabase.auth.getSession(),
        supabase
          .from('annonce_reactions')
          .select('id, annonce_id, user_id, emoji, created_at')
          .eq('annonce_id', annonceIdStr),
      ])

      if (!cancelled) {
        setSession(sessionData.session)
        if (reactionsData) setReactions(reactionsData)
        setLoading(false)
      }
    }

    void init()

    const {
      data: { subscription: authSub },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!cancelled) setSession(newSession)
    })

    return () => {
      cancelled = true
      authSub.unsubscribe()
    }
  }, [annonceIdStr, supabase])

  // Realtime subscription — paused when page is hidden (AC-9)
  useEffect(() => {
    type Channel = ReturnType<typeof supabase.channel>
    let channel: Channel | null = null

    function subscribe() {
      if (channel) return
      channel = supabase
        .channel(`reactions_${annonceIdStr}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'annonce_reactions',
            filter: `annonce_id=eq.${annonceIdStr}`,
          },
          (payload) => {
            if (payload.eventType === 'INSERT') {
              setReactions((prev) => {
                const newReaction = payload.new as Reaction
                // Guard contre les doublons (Realtime at-least-once delivery)
                if (prev.some((r) => r.id === newReaction.id)) return prev
                // Remplace l'optimistic si présent (même user + emoji, id différent)
                const alreadyOptimistic = prev.some(
                  (r) =>
                    r.user_id === newReaction.user_id &&
                    r.emoji === newReaction.emoji &&
                    r.id !== newReaction.id,
                )
                if (alreadyOptimistic) {
                  return prev.map((r) =>
                    r.user_id === newReaction.user_id && r.emoji === newReaction.emoji
                      ? newReaction
                      : r,
                  )
                }
                return [...prev, newReaction]
              })
            } else if (payload.eventType === 'DELETE') {
              setReactions((prev) => prev.filter((r) => r.id !== (payload.old as Reaction).id))
            }
          },
        )
        .subscribe()
    }

    function unsubscribe() {
      if (channel) {
        void supabase.removeChannel(channel)
        channel = null
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        subscribe()
        // Re-fetch pour rattraper les événements manqués pendant l'arrière-plan (AC-9)
        void supabase
          .from('annonce_reactions')
          .select('id, annonce_id, user_id, emoji, created_at')
          .eq('annonce_id', annonceIdStr)
          .then(({ data }) => {
            if (data) setReactions(data)
          })
      } else {
        unsubscribe()
      }
    }

    if (document.visibilityState === 'visible') {
      subscribe()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      unsubscribe()
    }
  }, [annonceIdStr, supabase])

  const handleReaction = useCallback(
    async (emoji: Emoji) => {
      // Utilisateur non connecté (AC-5)
      if (!session) {
        toast('Connectez-vous pour réagir', {
          action: {
            label: 'Connexion →',
            onClick: () => {
              window.location.href = '/connexion'
            },
          },
        })
        trackEvent('Reaction Login Prompt', { emoji })
        return
      }

      // Lock par emoji — bloque tant que l'appel DB est en vol (AC-7)
      // Évite les double-writes contradictoires si la DB répond en > 300ms
      if (pendingLock.current.has(emoji)) return
      pendingLock.current.add(emoji)

      try {
        const userId = session.user.id
        const currentReactions = reactionsRef.current
        const hasReacted = currentReactions.some((r) => r.user_id === userId && r.emoji === emoji)

        // Optimistic update (AC-4)
        if (hasReacted) {
          setReactions((prev) => prev.filter((r) => !(r.user_id === userId && r.emoji === emoji)))
        } else {
          const optimistic: Reaction = {
            id: crypto.randomUUID(),
            annonce_id: annonceIdStr,
            user_id: userId,
            emoji,
            created_at: new Date().toISOString(),
          }
          setReactions((prev) => [...prev, optimistic])
        }

        // Appel DB — ternaire évité pour garder l'inférence de type correcte
        let dbError: { message: string; code: string } | null = null
        if (hasReacted) {
          const { error } = await supabase
            .from('annonce_reactions')
            .delete()
            .match({ annonce_id: annonceIdStr, user_id: userId, emoji })
          dbError = error
        } else {
          const { error } = await supabase
            .from('annonce_reactions')
            .insert({ annonce_id: annonceIdStr, user_id: userId, emoji })
          dbError = error
        }
        const error = dbError

        if (error) {
          // Session expirée → logout local
          if (error.code === 'PGRST301' || error.message.includes('JWT')) {
            setSession(null)
            window.location.href = '/connexion'
            return
          }

          // Rollback : recharger depuis DB (AC-4)
          const { data } = await supabase
            .from('annonce_reactions')
            .select('id, annonce_id, user_id, emoji, created_at')
            .eq('annonce_id', annonceIdStr)
          if (data) setReactions(data)
          toast.error('Une erreur est survenue. Veuillez réessayer.')
          return
        }

        // Plausible analytics
        trackEvent(hasReacted ? 'Reaction Removed' : 'Reaction Added', {
          emoji,
          ...(paroisseSlug ? { paroisse: paroisseSlug } : {}),
        })
      } finally {
        pendingLock.current.delete(emoji)
      }
    },
    [session, annonceIdStr, supabase, paroisseSlug],
  )

  // Compteurs agrégés par emoji (AC-6)
  const counts = useMemo(
    () =>
      EMOJIS.reduce<Record<string, number>>((acc, e) => {
        acc[e] = reactions.filter((r) => r.emoji === e).length
        return acc
      }, {}),
    [reactions],
  )

  const userReactions = useMemo(
    () =>
      new Set(
        session ? reactions.filter((r) => r.user_id === session.user.id).map((r) => r.emoji) : [],
      ),
    [reactions, session],
  )

  if (loading) {
    return (
      <div aria-label="Chargement des réactions" aria-busy="true">
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'var(--c-text-muted)',
            marginBottom: 10,
          }}
        >
          Réactions
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {EMOJIS.map((e) => (
            <div
              key={e}
              style={{
                height: 36,
                width: 60,
                borderRadius: 9999,
                background: 'var(--c-neutral-100)',
                animation: 'pulse 1.5s ease-in-out infinite',
              }}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div role="group" aria-label="Réactions à l'annonce">
      {/* Section label — canvas "micro" style */}
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--c-text-muted)',
          marginBottom: 10,
        }}
      >
        Réactions
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {EMOJIS.map((emoji) => {
          const count = counts[emoji] ?? 0
          const isActive = userReactions.has(emoji)
          const name = EMOJI_NAMES[emoji]

          return (
            <button
              key={emoji}
              type="button"
              onClick={() => void handleReaction(emoji)}
              aria-label={`Réagir avec ${name}`}
              aria-pressed={isActive}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 12px',
                borderRadius: 9999,
                background: isActive ? 'rgba(122,158,126,0.16)' : 'var(--c-surface)',
                border: isActive ? '1.5px solid var(--c-secondary)' : '1px solid var(--c-border)',
                fontSize: 14,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              <span role="img" aria-hidden="true" style={{ fontSize: 16 }}>
                {emoji}
              </span>
              {count > 0 ? (
                <span
                  aria-label={`${String(count)} réaction${count > 1 ? 's' : ''} ${name}`}
                  style={{ fontSize: 12, color: 'var(--c-text-secondary)' }}
                >
                  {count}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
