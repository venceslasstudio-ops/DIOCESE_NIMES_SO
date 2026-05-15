'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'
import type { CommentRow, CommentWithAuthor } from '@/lib/comments/types'
import { CommentItem } from './comment-item'
import { CommentForm } from './comment-form'

interface Props {
  annonceId: number
  annonceSlug?: string
  paroisseSlug?: string
}

interface Profile {
  user_id: string
  nom: string | null
  photo: string | null
}

const PAGE_SIZE = 20

function mergeProfiles(rows: CommentRow[], profiles: Profile[]): CommentWithAuthor[] {
  const byId = new Map(profiles.map((p) => [p.user_id, p]))
  return rows.map((r) => {
    const p = byId.get(r.user_id)
    return { ...r, author_nom: p?.nom ?? null, author_photo: p?.photo ?? null }
  })
}

export function CommentsSection({ annonceId, annonceSlug = '', paroisseSlug = '' }: Props) {
  const annonceIdStr = String(annonceId)
  const supabase = useRef(createBrowserClient()).current

  const [comments, setComments] = useState<CommentWithAuthor[]>([])
  const [visibleCount, setVisibleCount] = useState(0)
  const [totalInDb, setTotalInDb] = useState(0)
  const [loadedTotal, setLoadedTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [oldestCreatedAt, setOldestCreatedAt] = useState<string | null>(null)
  const [currentUser, setCurrentUser] = useState<{ id: string } | null>(null)

  useEffect(() => {
    void supabase.auth.getUser().then(({ data: { user } }) => {
      setCurrentUser(user ? { id: user.id } : null)
    })
  }, [supabase])

  const fetchProfiles = useCallback(
    async (userIds: string[]): Promise<Profile[]> => {
      if (userIds.length === 0) return []
      const unique = [...new Set(userIds)]
      const { data } = await supabase
        .from('public_profiles')
        .select('user_id, nom, photo')
        .in('user_id', unique)
      return data ?? []
    },
    [supabase],
  )

  const fetchInitial = useCallback(async () => {
    setLoading(true)

    const [countRes, rowsRes] = await Promise.all([
      supabase
        .from('annonce_commentaires')
        .select('*', { count: 'exact', head: true })
        .eq('annonce_id', annonceIdStr),
      supabase
        .from('annonce_commentaires')
        .select('*')
        .eq('annonce_id', annonceIdStr)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE),
    ])

    const total = countRes.count ?? 0
    setTotalInDb(total)

    const rowsDesc = (rowsRes.data ?? []) as CommentRow[]
    const profiles = await fetchProfiles(rowsDesc.map((r) => r.user_id))
    // Reverse to display chronologically (ASC)
    const withAuthors = mergeProfiles([...rowsDesc].reverse(), profiles)

    setComments(withAuthors)
    setLoadedTotal(rowsDesc.length)
    // Oldest = last in DESC list = cursor for next "load previous"
    setOldestCreatedAt(rowsDesc.at(-1)?.created_at ?? null)

    // Display total thread size (includes soft-deleted, shown as "[Commentaire supprime]")
    setVisibleCount(total)

    setLoading(false)
  }, [annonceIdStr, supabase, fetchProfiles])

  useEffect(() => {
    void fetchInitial()
  }, [fetchInitial])

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel(`comments:${annonceIdStr}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'annonce_commentaires',
          filter: `annonce_id=eq.${annonceIdStr}`,
        },
        (payload) => {
          const row = payload.new as CommentRow
          void fetchProfiles([row.user_id]).then((profiles) => {
            const withAuthor: CommentWithAuthor = {
              ...row,
              author_nom: profiles[0]?.nom ?? null,
              author_photo: profiles[0]?.photo ?? null,
            }
            setComments((prev) => [...prev, withAuthor])
            setTotalInDb((prev) => prev + 1)
            setLoadedTotal((prev) => prev + 1)
            setVisibleCount((prev) => prev + 1)
          })
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'annonce_commentaires',
          filter: `annonce_id=eq.${annonceIdStr}`,
        },
        (payload) => {
          const updated = payload.new as CommentRow
          setComments((prev) => prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)))
          // visibleCount = total thread size (includes deleted), no decrement needed
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [annonceIdStr, supabase, fetchProfiles])

  const previousAvailable = Math.max(0, totalInDb - loadedTotal)

  const loadMorePrevious = useCallback(async () => {
    if (!oldestCreatedAt || loadingMore) return
    setLoadingMore(true)

    const { data } = await supabase
      .from('annonce_commentaires')
      .select('*')
      .eq('annonce_id', annonceIdStr)
      .lt('created_at', oldestCreatedAt)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE)

    const rowsDesc = (data ?? []) as CommentRow[]
    if (rowsDesc.length > 0) {
      const profiles = await fetchProfiles(rowsDesc.map((r) => r.user_id))
      const withAuthors = mergeProfiles([...rowsDesc].reverse(), profiles)
      setComments((prev) => [...withAuthors, ...prev])
      setLoadedTotal((prev) => prev + rowsDesc.length)
      setOldestCreatedAt(rowsDesc.at(-1)?.created_at ?? null)
    }

    setLoadingMore(false)
  }, [oldestCreatedAt, loadingMore, annonceIdStr, supabase, fetchProfiles])

  return (
    <section aria-label="Commentaires" style={{ marginTop: 24 }}>
      {/* Header canvas "micro" style : "Commentaires · N" */}
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--c-text-muted)',
          marginBottom: 10,
        }}
        role="heading"
        aria-level={2}
      >
        Commentaires
        {/* role="status" toujours rendu — requis par les tests a11y */}
        <span role="status" aria-live="polite" aria-atomic="true">
          {visibleCount > 0 ? <> &middot; {visibleCount}</> : null}
        </span>
      </div>

      {loading ? (
        <p
          style={{ fontSize: 13, color: 'var(--c-text-muted)', padding: '8px 0' }}
          aria-busy="true"
        >
          Chargement des commentaires...
        </p>
      ) : (
        <>
          {previousAvailable > 0 ? (
            <button
              type="button"
              onClick={() => void loadMorePrevious()}
              disabled={loadingMore}
              style={{
                fontSize: 13,
                color: 'var(--c-secondary)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                marginBottom: 12,
                opacity: loadingMore ? 0.5 : 1,
              }}
            >
              {loadingMore
                ? 'Chargement...'
                : `Voir les ${String(previousAvailable)} commentaires precedents`}
            </button>
          ) : null}

          {comments.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--c-text-muted)', padding: '8px 0' }}>
              Aucun commentaire pour l&apos;instant. Soyez le premier a reagir !
            </p>
          ) : (
            <ol style={{ listStyle: 'none', padding: 0, margin: '0 0 8px' }}>
              {comments.map((comment) => (
                <CommentItem
                  key={comment.id}
                  comment={comment}
                  currentUserId={currentUser?.id ?? null}
                />
              ))}
            </ol>
          )}
        </>
      )}

      {/* Composer canvas style */}
      <div style={{ marginTop: 8 }}>
        <CommentForm
          annonceId={annonceIdStr}
          annonceSlug={annonceSlug}
          paroisseSlug={paroisseSlug}
          currentUser={currentUser}
        />
      </div>
    </section>
  )
}
