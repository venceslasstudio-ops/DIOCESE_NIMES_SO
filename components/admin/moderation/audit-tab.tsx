'use client'

import { useCallback, useEffect, useState } from 'react'

interface AuditDoc {
  id: string | number
  action: string
  targetType: string
  targetId: string
  userId: string
  createdAt: string
  payloadDiff: unknown
}

interface AuditResponse {
  docs: AuditDoc[]
  totalDocs: number
  totalPages: number
  page: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export function AuditTab({ userRole }: { userRole: string }) {
  const [data, setData] = useState<AuditResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')

  const fetchAudit = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('limit', '50')
      if (q) params.set('q', q)

      const res = await fetch(`/api/admin/moderation/audit?${params.toString()}`)
      if (!res.ok) throw new Error('Erreur lors du chargement')
      const json = (await res.json()) as AuditResponse
      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }, [page, q])

  useEffect(() => {
    void fetchAudit()
  }, [fetchAudit])

  const exportCsv = async () => {
    try {
      const res = await fetch('/api/admin/moderation/audit/export.csv')
      if (!res.ok) throw new Error('Export échoué')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'audit-moderation.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur export')
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          placeholder="Rechercher dans l'audit…"
          className="bg-background min-w-[240px] rounded-md border px-3 py-1.5 text-sm"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
        />
        {userRole === 'super-admin' ? (
          <button
            className="hover:bg-muted rounded-md border px-3 py-1.5 text-sm"
            onClick={() => {
              void exportCsv()
            }}
          >
            Export CSV
          </button>
        ) : null}
      </div>

      {loading ? (
        <p className="text-muted-foreground">Chargement…</p>
      ) : error ? (
        <p className="text-destructive">{error}</p>
      ) : !data || data.docs.length === 0 ? (
        <p className="text-muted-foreground">Aucun événement d&apos;audit.</p>
      ) : (
        <>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-border border-b">
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Date
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Acteur
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Action
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Cible
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Type
                </th>
              </tr>
            </thead>
            <tbody>
              {data.docs.map((row) => (
                <tr key={String(row.id)} className="border-border hover:bg-muted/50 border-b">
                  <td className="px-2 py-2">{new Date(row.createdAt).toLocaleString('fr-FR')}</td>
                  <td className="px-2 py-2">{row.userId}</td>
                  <td className="px-2 py-2 font-mono text-xs">{row.action}</td>
                  <td className="px-2 py-2">{row.targetId}</td>
                  <td className="px-2 py-2">{row.targetType}</td>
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
