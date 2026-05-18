'use client'

import { useEffect, useState } from 'react'

export const dynamic = 'force-dynamic'

interface CampagneItem {
  id: number
  externalId: string
  titre: string
  slug: string
  statut: string
  categorie: string
  priorite: number
  lastFetchedAt: string | null
  sourceMode: string
}

export default function AdminCampagnesPage() {
  const [campagnes, setCampagnes] = useState<CampagneItem[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [result, setResult] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void fetchCampagnes()
  }, [])

  async function fetchCampagnes() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/campagnes/list')
      if (!res.ok) {
        const data: { error?: string } = await res.json()
        setError(data.error ?? `Erreur ${String(res.status)}`)
        setCampagnes([])
        return
      }
      const data: { campagnes: CampagneItem[] } = await res.json()
      setCampagnes(data.campagnes)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur réseau')
      setCampagnes([])
    } finally {
      setLoading(false)
    }
  }

  async function handleSync() {
    setSyncing(true)
    setError(null)
    setResult(null)
    try {
      const res = await fetch('/api/admin/campagnes/sync', { method: 'POST' })
      const data: Record<string, unknown> & { error?: string } = await res.json()
      if (!res.ok) {
        setError(data.error ?? `Erreur ${String(res.status)}`)
      } else {
        setResult(data)
        void fetchCampagnes()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur réseau')
    } finally {
      setSyncing(false)
    }
  }

  function handleForceDeactivate(id: number) {
    void (async () => {
      try {
        const res = await fetch(`/api/admin/campagnes/${String(id)}/deactivate`, {
          method: 'POST',
        })
        if (!res.ok) {
          const data: { error?: string } = await res.json()
          setError(data.error ?? `Erreur ${String(res.status)}`)
          return
        }
        void fetchCampagnes()
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erreur réseau')
      }
    })()
  }

  function formatAge(dateStr: string | null): string {
    if (!dateStr) return 'Jamais'
    const d = new Date(dateStr)
    const diffMs = Date.now() - d.getTime()
    const diffH = Math.floor(diffMs / (1000 * 60 * 60))
    if (diffH < 1) return "À l'instant"
    if (diffH < 24) return `Il y a ${diffH} h`
    const diffD = Math.floor(diffH / 24)
    return `Il y a ${diffD} j`
  }

  return (
    <div className="mx-auto max-w-4xl p-6">
      <h1 className="mb-4 text-2xl font-bold">Campagnes de donations (cache)</h1>

      <div className="mb-6 flex gap-3">
        <button
          onClick={() => {
            void handleSync()
          }}
          disabled={syncing}
          className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {syncing ? 'Synchronisation…' : 'Resynchroniser maintenant'}
        </button>
        <button
          onClick={() => {
            void fetchCampagnes()
          }}
          disabled={loading}
          className="rounded border border-gray-300 px-4 py-2 disabled:opacity-50"
        >
          {loading ? 'Chargement…' : 'Rafraîchir'}
        </button>
      </div>

      {error ? (
        <div className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-red-700">{error}</div>
      ) : null}

      {result ? (
        <pre className="mb-4 overflow-auto rounded border bg-gray-50 p-3 text-sm">
          {JSON.stringify(result, null, 2)}
        </pre>
      ) : null}

      {loading ? (
        <p className="text-gray-500">Chargement…</p>
      ) : campagnes.length === 0 ? (
        <p className="text-gray-500">Aucune campagne en cache.</p>
      ) : (
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2 pr-4">Titre</th>
              <th className="py-2 pr-4">Statut</th>
              <th className="py-2 pr-4">Catégorie</th>
              <th className="py-2 pr-4">Priorité</th>
              <th className="py-2 pr-4">Source</th>
              <th className="py-2 pr-4">Dernière sync</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {campagnes.map((c) => (
              <tr key={c.id} className="border-b">
                <td className="py-2 pr-4 font-medium">{c.titre}</td>
                <td className="py-2 pr-4">
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-xs ${
                      c.statut === 'active'
                        ? 'bg-green-100 text-green-800'
                        : c.statut === 'terminee'
                          ? 'bg-gray-100 text-gray-600'
                          : 'bg-orange-100 text-orange-800'
                    }`}
                  >
                    {c.statut}
                  </span>
                </td>
                <td className="py-2 pr-4">{c.categorie}</td>
                <td className="py-2 pr-4">{c.priorite}</td>
                <td className="py-2 pr-4">{c.sourceMode}</td>
                <td className="py-2 pr-4 text-gray-600">{formatAge(c.lastFetchedAt)}</td>
                <td className="py-2">
                  {c.statut === 'active' ? (
                    <button
                      onClick={() => {
                        handleForceDeactivate(c.id)
                      }}
                      className="text-xs text-red-600 underline"
                    >
                      Désactiver
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
