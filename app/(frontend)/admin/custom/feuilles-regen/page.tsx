'use client'

import { useState } from 'react'

export const dynamic = 'force-dynamic'

const PAROISSES = [
  { slug: 'bethleem', label: 'Bethléem' },
  { slug: 'notre-dame-des-enfants', label: 'Notre-Dame des Enfants' },
  { slug: 'caissargues', label: 'Caissargues' },
  { slug: 'saint-pierre', label: 'Saint-Pierre' },
  { slug: 'saint-cesaire', label: 'Saint-Césaire' },
]

function getMonday(date: Date): string {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  return d.toISOString().split('T')[0] ?? ''
}

export default function FeuillesRegenPage() {
  const [paroisseSlug, setParoisseSlug] = useState(PAROISSES[0]?.slug ?? 'bethleem')
  const [weekStart, setWeekStart] = useState(getMonday(new Date()))
  const [force, setForce] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault()
    void (async () => {
      setLoading(true)
      setError(null)
      setResult(null)

      try {
        const res = await fetch('/api/admin/feuille/regenerate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paroisseSlug, weekStart, force }),
        })
        const data: { error?: string; result?: Record<string, unknown> } = await res.json()
        if (!res.ok) {
          setError(data.error ?? `Erreur HTTP ${String(res.status)}`)
        } else {
          setResult(data.result ?? null)
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erreur réseau')
      } finally {
        setLoading(false)
      }
    })()
  }

  return (
    <div className="mx-auto max-w-xl p-6">
      <h1 className="mb-4 text-2xl font-bold">Régénération manuelle : feuilles paroissiales</h1>
      <form
        onSubmit={(e) => {
          handleSubmit(e)
        }}
        className="space-y-4"
      >
        <div>
          <label htmlFor="paroisse" className="mb-1 block text-sm font-medium">
            Paroisse
          </label>
          <select
            id="paroisse"
            value={paroisseSlug}
            onChange={(e) => {
              setParoisseSlug(e.target.value)
            }}
            className="w-full rounded border px-3 py-2"
          >
            {PAROISSES.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="weekStart" className="mb-1 block text-sm font-medium">
            Semaine (lundi)
          </label>
          <input
            id="weekStart"
            type="date"
            value={weekStart}
            onChange={(e) => {
              setWeekStart(e.target.value)
            }}
            className="w-full rounded border px-3 py-2"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            id="force"
            type="checkbox"
            checked={force}
            onChange={(e) => {
              setForce(e.target.checked)
            }}
          />
          <label htmlFor="force" className="text-sm">
            Forcer (bypass dédup hash)
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {loading ? 'Régénération en cours…' : 'Régénérer'}
        </button>
      </form>

      {error ? (
        <div className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-red-700">{error}</div>
      ) : null}

      {result ? (
        <pre className="mt-4 overflow-auto rounded border bg-gray-50 p-3 text-sm">
          {JSON.stringify(result, null, 2)}
        </pre>
      ) : null}
    </div>
  )
}
