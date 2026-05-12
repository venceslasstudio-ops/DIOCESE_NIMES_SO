'use client'

import { useCallback, useEffect, useState } from 'react'

interface UserDoc {
  id: string | number
  nom: string
  email: string
  createdAt: string
  paroisse?: { nom?: string } | string | number | null
  role: string
}

interface UsersResponse {
  docs: UserDoc[]
  totalDocs: number
  totalPages: number
  page: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export function ComptesTab() {
  const [data, setData] = useState<UsersResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ age: '', q: '' })

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('limit', '50')
      if (filters.age) params.set('age', filters.age)
      if (filters.q) params.set('q', filters.q)

      const res = await fetch(`/api/admin/moderation/comptes?${params.toString()}`)
      if (!res.ok) throw new Error('Erreur lors du chargement')
      const json = (await res.json()) as UsersResponse
      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }, [page, filters])

  useEffect(() => {
    void fetchUsers()
  }, [fetchUsers])

  const handleAction = async (userId: string | number, action: 'verify' | 'suspend') => {
    try {
      const res = await fetch('/api/admin/moderation/comptes/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action }),
      })
      if (!res.ok) throw new Error('Action échouée')
      void fetchUsers()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur')
    }
  }

  const paroisseName = (p: UserDoc['paroisse']) => {
    if (typeof p === 'object' && p !== null) return p.nom ?? '-'
    return '-'
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-3">
        <select
          className="bg-background rounded-md border px-3 py-1.5 text-sm"
          value={filters.age}
          onChange={(e) => {
            setFilters((f) => ({ ...f, age: e.target.value }))
            setPage(1)
          }}
        >
          <option value="">Toute ancienneté</option>
          <option value="&lt;7j">&lt; 7 jours</option>
          <option value="7-30j">7–30 jours</option>
          <option value="&gt;30j">&gt; 30 jours</option>
        </select>

        <input
          type="search"
          placeholder="Rechercher (nom, email…)"
          className="bg-background min-w-[200px] rounded-md border px-3 py-1.5 text-sm"
          value={filters.q}
          onChange={(e) => {
            setFilters((f) => ({ ...f, q: e.target.value }))
            setPage(1)
          }}
        />
      </div>

      {loading ? (
        <p className="text-muted-foreground">Chargement…</p>
      ) : error ? (
        <p className="text-destructive">{error}</p>
      ) : !data || data.docs.length === 0 ? (
        <p className="text-muted-foreground">Aucun compte à vérifier. 🕊️</p>
      ) : (
        <>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-border border-b">
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Nom
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Email
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Paroisse
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Inscrit le
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {data.docs.map((u) => (
                <tr key={String(u.id)} className="border-border hover:bg-muted/50 border-b">
                  <td className="px-2 py-2">{u.nom}</td>
                  <td className="px-2 py-2">{u.email}</td>
                  <td className="px-2 py-2">{paroisseName(u.paroisse)}</td>
                  <td className="px-2 py-2">{new Date(u.createdAt).toLocaleDateString('fr-FR')}</td>
                  <td className="px-2 py-2">
                    <div className="flex flex-wrap gap-1">
                      <button
                        className="rounded-md bg-green-600 px-2 py-1 text-xs text-white hover:bg-green-700"
                        onClick={() => {
                          void handleAction(u.id, 'verify')
                        }}
                      >
                        Vérifier
                      </button>
                      <button
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-md px-2 py-1 text-xs"
                        onClick={() => {
                          void handleAction(u.id, 'suspend')
                        }}
                      >
                        Suspendre
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {data.totalPages > 1 ? (
            <nav aria-label="Pagination" className="mt-4 flex items-center gap-3">
              <button
                className="hover:bg-muted rounded-md border px-3 py-1.5 text-sm disabled:opacity-40"
                disabled={!data.hasPrevPage}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1))
                }}
              >
                Précédent
              </button>
              <span className="text-muted-foreground text-sm">
                Page {data.page} sur {data.totalPages}
              </span>
              <button
                className="hover:bg-muted rounded-md border px-3 py-1.5 text-sm disabled:opacity-40"
                disabled={!data.hasNextPage}
                onClick={() => {
                  setPage((p) => p + 1)
                }}
              >
                Suivant
              </button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  )
}
