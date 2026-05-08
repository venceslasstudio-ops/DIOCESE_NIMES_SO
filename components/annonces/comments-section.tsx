'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'
import type { CommentRow, CommentWithAuthor } from '@/lib/comments/types'
import { CommentItem } from './comment-item'
import { CommentForm } from './comment-form'

interface Props {
  annonceId: number
  annonceSlug?: string
}

interface Profile { user_id: string; nom: string | null; photo: string | null }

const PAGE_SIZE = 20

function mergeProfiles(rows: CommentRow[], profiles: Profile[]): CommentWithAuthor[] {
  const byId = new Map(profiles.map((p) => [p.user_id, p]))
  return rows.map((r) => {
    const p = byId.get(r.user_id)
    return { ...r, author_nom: p?.nom ?? null, author_photo: p?.photo ?? null }
  })
}

export function CommentsSection({ annonceId, annonceSlug = '' }: Props) {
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

    const visible = withAuthors.filter((c) => c.deleted_at === null).length
    setVisibleCount(visible + Math.max(0, total - rowsDesc.length))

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
          setComments((prev) =>
            prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)),
          )
          // Soft delete: decrement visible count
          if (updated.deleted_at !== null) {
            setVisibleCount((prev) => Math.max(0, prev - 1))
          }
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
    <section aria-label="Commentaires" className="border-border mt-8 border-t pt-6">
      {/* Header */}
      <div className="mb-4 flex items-baseline gap-2">
        <h2 className="font-display text-lg font-semibold">Commentaires</h2>
        <span
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="text-muted-foreground text-sm"
        >
          {visibleCount} commentaire{visibleCount !== 1 ? 's' : ''}
        </span>
      </div>

      {loading ? (
        <p className="text-muted-foreground py-4 text-sm" aria-busy="true">
          Chargement des commentaires…
        </p>
      ) : (
        <>
          {previousAvailable > 0 ? (
            <button
              type="button"
              onClick={() => void loadMorePrevious()}
              disabled={loadingMore}
              className="text-primary mb-4 text-sm hover:underline disabled:opacity-50"
            >
              {loadingMore
                ? 'Chargement…'
                : `Voir les ${String(previousAvailable)} commentaires précédents`}
            </button>
          ) : null}

          {comments.length === 0 ? (
            <p className="text-muted-foreground py-4 text-sm">
              {"Aucun commentaire pour l'instant. Soyez le premier à réagir !"}
            </p>
          ) : (
            <ol className="space-y-4">
              {comments.map((comment) => (
                <CommentItem
                  key={comment.id}
                  comment={comment}
                  currentUserId={currentUser?.id ?? null}
                  annonceSlug={annonceSlug}
                />
              ))}
            </ol>
          )}
        </>
      )}

      {/* Comment form */}
      <div className="mt-6">
        <CommentForm
          annonceId={annonceIdStr}
          annonceSlug={annonceSlug}
          currentUser={currentUser}
        />
      </div>
    </section>
  )
}
