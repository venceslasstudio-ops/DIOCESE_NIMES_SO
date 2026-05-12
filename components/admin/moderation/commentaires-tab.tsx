'use client'

import { useCallback, useEffect, useState } from 'react'

interface CommentDoc {
  id: string
  contenu: string
  created_at: string
  is_flagged: boolean
  annonce_id: string
  user_id: string
  public_profiles?: { nom?: string } | null
}

export function CommentairesTab() {
  const [docs, setDocs] = useState<CommentDoc[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState('')

  const fetchComments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filter) params.set('q', filter)
      const res = await fetch(`/api/admin/moderation/commentaires?${params.toString()}`)
      if (!res.ok) throw new Error('Erreur lors du chargement')
      const json = (await res.json()) as { docs: CommentDoc[] }
      setDocs(json.docs)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => {
    void fetchComments()
  }, [fetchComments])

  const handleAction = async (commentId: string, action: 'approve' | 'delete') => {
    try {
      const res = await fetch('/api/admin/moderation/commentaires/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commentId, action }),
      })
      if (!res.ok) throw new Error('Action échouée')
      void fetchComments()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur')
    }
  }

  const authorName = (c: CommentDoc) =>
    (typeof c.public_profiles === 'object' && c.public_profiles?.nom) ?? 'Anonyme'

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          placeholder="Rechercher dans les commentaires…"
          className="bg-background min-w-[240px] rounded-md border px-3 py-1.5 text-sm"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value)
          }}
        />
      </div>

      {loading ? (
        <p className="text-muted-foreground">Chargement…</p>
      ) : error ? (
        <p className="text-destructive">{error}</p>
      ) : docs.length === 0 ? (
        <p className="text-muted-foreground">Aucun commentaire flaggé. 🕊️</p>
      ) : (
        <div className="space-y-3">
          {docs.map((c) => (
            <div key={c.id} className="bg-card rounded-lg border p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-muted-foreground mb-1 text-xs">
                    {authorName(c)} · {new Date(c.created_at).toLocaleString('fr-FR')} · Annonce{' '}
                    {c.annonce_id}
                  </p>
                  <p className="text-sm">{c.contenu}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    className="rounded-md bg-green-600 px-2 py-1 text-xs text-white hover:bg-green-700"
                    onClick={() => {
                      void handleAction(c.id, 'approve')
                    }}
                  >
                    Approuver
                  </button>
                  <button
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-md px-2 py-1 text-xs"
                    onClick={() => {
                      void handleAction(c.id, 'delete')
                    }}
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
