'use client'

import { useCallback, useEffect, useState } from 'react'

interface TicketDoc {
  id: string | number
  type: string
  targetId: string
  motif: string
  details?: string
  statut: string
  createdAt: string
  signalePar?: { id: string | number; nom?: string; email?: string } | string | number
  traitePar?: { id: string | number; nom?: string; email?: string } | string | number
}

interface TicketsResponse {
  docs: TicketDoc[]
  totalDocs: number
  totalPages: number
  page: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

const statutLabels: Record<string, string> = {
  en_attente: 'En attente',
  en_traitement: 'En traitement',
  resolu: 'Résolu',
  rejete: 'Rejeté',
}

const statutBadges: Record<string, string> = {
  en_attente: 'bg-yellow-100 text-yellow-800',
  en_traitement: 'bg-blue-100 text-blue-800',
  resolu: 'bg-green-100 text-green-800',
  rejete: 'bg-gray-100 text-gray-800',
}

const typeLabels: Record<string, string> = {
  commentaire: 'Commentaire',
  annonce: 'Annonce',
  'petite-annonce': 'Petite annonce',
  mission: 'Mission',
  message: 'Message',
}

const motifLabels: Record<string, string> = {
  inapproprie: 'Inapproprié',
  spam: 'Spam',
  hors_sujet: 'Hors-sujet',
  faux_profil: 'Faux profil',
  autre: 'Autre',
}

export function SignalementsTab() {
  const [data, setData] = useState<TicketsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({
    statut: 'en_attente',
    type: 'tous',
    motif: 'tous',
    period: '',
    q: '',
  })

  const fetchTickets = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('limit', '50')
      if (filters.statut !== 'tous') params.set('statut', filters.statut)
      if (filters.type !== 'tous') params.set('type', filters.type)
      if (filters.motif !== 'tous') params.set('motif', filters.motif)
      if (filters.period) params.set('period', filters.period)
      if (filters.q) params.set('q', filters.q)

      const res = await fetch(`/api/admin/moderation/signalements?${params.toString()}`)
      if (!res.ok) throw new Error('Erreur lors du chargement')
      const json = (await res.json()) as TicketsResponse
      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }, [page, filters])

  useEffect(() => {
    void fetchTickets()
  }, [fetchTickets])

  const resolveName = (
    field: { id: string | number; nom?: string; email?: string } | string | number | undefined,
  ) => {
    if (typeof field === 'object') {
      return field.nom ?? field.email ?? String(field.id)
    }
    return String(field ?? '-')
  }

  const handleAction = async (ticketId: string | number, action: 'take' | 'resolve' | 'reject') => {
    try {
      const res = await fetch('/api/admin/moderation/signalements/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId, action }),
      })
      if (!res.ok) throw new Error('Action échouée')
      void fetchTickets()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur')
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-3">
        <select
          className="bg-background rounded-md border px-3 py-1.5 text-sm"
          value={filters.statut}
          onChange={(e) => {
            setFilters((f) => ({ ...f, statut: e.target.value }))
            setPage(1)
          }}
        >
          <option value="en_attente">En attente</option>
          <option value="en_traitement">En traitement</option>
          <option value="resolu">Résolu</option>
          <option value="rejete">Rejeté</option>
          <option value="tous">Tous</option>
        </select>

        <select
          className="bg-background rounded-md border px-3 py-1.5 text-sm"
          value={filters.type}
          onChange={(e) => {
            setFilters((f) => ({ ...f, type: e.target.value }))
            setPage(1)
          }}
        >
          <option value="tous">Tous types</option>
          <option value="commentaire">Commentaire</option>
          <option value="annonce">Annonce</option>
          <option value="petite-annonce">Petite annonce</option>
          <option value="mission">Mission</option>
          <option value="message">Message</option>
        </select>

        <select
          className="bg-background rounded-md border px-3 py-1.5 text-sm"
          value={filters.motif}
          onChange={(e) => {
            setFilters((f) => ({ ...f, motif: e.target.value }))
            setPage(1)
          }}
        >
          <option value="tous">Tous motifs</option>
          <option value="inapproprie">Inapproprié</option>
          <option value="spam">Spam</option>
          <option value="hors_sujet">Hors-sujet</option>
          <option value="faux_profil">Faux profil</option>
          <option value="autre">Autre</option>
        </select>

        <select
          className="bg-background rounded-md border px-3 py-1.5 text-sm"
          value={filters.period}
          onChange={(e) => {
            setFilters((f) => ({ ...f, period: e.target.value }))
            setPage(1)
          }}
        >
          <option value="">Toute période</option>
          <option value="7j">7 jours</option>
          <option value="30j">30 jours</option>
        </select>

        <input
          type="search"
          placeholder="Rechercher (ID, détails…)"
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
        <p className="text-muted-foreground">Aucun ticket. Bon travail ! 🕊️</p>
      ) : (
        <>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-border border-b">
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Type
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Motif
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Cible
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Signalé par
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Statut
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Date
                </th>
                <th scope="col" className="px-2 py-2 text-left font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {data.docs.map((ticket) => (
                <tr key={String(ticket.id)} className="border-border hover:bg-muted/50 border-b">
                  <td className="px-2 py-2">{typeLabels[ticket.type] ?? ticket.type}</td>
                  <td className="px-2 py-2">{motifLabels[ticket.motif] ?? ticket.motif}</td>
                  <td className="px-2 py-2">
                    <button
                      className="text-primary hover:underline"
                      onClick={() => {
                        console.log(`[moderation] open drawer ticket ${String(ticket.id)}`)
                      }}
                    >
                      {ticket.targetId}
                    </button>
                  </td>
                  <td className="px-2 py-2">{resolveName(ticket.signalePar)}</td>
                  <td className="px-2 py-2">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        statutBadges[ticket.statut] ?? 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {statutLabels[ticket.statut] ?? ticket.statut}
                    </span>
                  </td>
                  <td className="px-2 py-2">
                    {new Date(ticket.createdAt).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex flex-wrap gap-1">
                      {ticket.statut === 'en_attente' ? (
                        <button
                          className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-md px-2 py-1 text-xs"
                          onClick={() => {
                            void handleAction(ticket.id, 'take')
                          }}
                        >
                          Prendre
                        </button>
                      ) : null}
                      {ticket.statut === 'en_traitement' ? (
                        <>
                          <button
                            className="rounded-md bg-green-600 px-2 py-1 text-xs text-white hover:bg-green-700"
                            onClick={() => {
                              void handleAction(ticket.id, 'resolve')
                            }}
                          >
                            Résoudre
                          </button>
                          <button
                            className="rounded-md bg-gray-600 px-2 py-1 text-xs text-white hover:bg-gray-700"
                            onClick={() => {
                              void handleAction(ticket.id, 'reject')
                            }}
                          >
                            Rejeter
                          </button>
                        </>
                      ) : null}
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
