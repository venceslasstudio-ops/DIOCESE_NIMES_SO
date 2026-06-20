'use client'

import React, { useEffect, useState } from 'react'
import { WpSyncKpi } from '@/components/admin/wp-sync-kpi'
import { WpSyncQueueTable } from '@/components/admin/wp-sync-queue-table'

export const dynamic = 'force-dynamic'

interface DashboardData {
  wpSyncEnabled: boolean
  health: { ok: boolean; latencyMs: number; version?: string }
  kpis: { success: number; failure: number; skipped: number }
  queue: unknown[]
}

export default function WpSyncAdminPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toggleLoading, setToggleLoading] = useState(false)
  const [retryLoading, setRetryLoading] = useState(false)

  async function fetchDashboard() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/wp-sync/dashboard')
      if (!res.ok) {
        const d: { error?: string } = await res.json()
        throw new Error(d.error ?? `HTTP ${String(res.status)}`)
      }
      const d: DashboardData = await res.json()
      setData(d)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchDashboard()
  }, [])

  async function handleToggle() {
    if (!data) return
    setToggleLoading(true)
    try {
      const res = await fetch('/api/admin/wp-sync/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !data.wpSyncEnabled }),
      })
      if (!res.ok) {
        const d: { error?: string } = await res.json()
        throw new Error(d.error ?? `HTTP ${String(res.status)}`)
      }
      await fetchDashboard()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur')
    } finally {
      setToggleLoading(false)
    }
  }

  async function handleRetryAll() {
    setRetryLoading(true)
    try {
      const res = await fetch('/api/admin/wp-sync/retry-all', { method: 'POST' })
      if (!res.ok) {
        const d: { error?: string } = await res.json()
        throw new Error(d.error ?? `HTTP ${String(res.status)}`)
      }
      await fetchDashboard()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur')
    } finally {
      setRetryLoading(false)
    }
  }

  if (loading && !data) {
    return <div className="p-6">Chargement…</div>
  }

  return (
    <div className="mx-auto max-w-5xl p-6">
      <h1 className="mb-4 text-2xl font-bold">Synchronisation WordPress</h1>

      {error ? (
        <div className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-red-700">{error}</div>
      ) : null}

      {data ? (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-4">
            <div
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${
                data.health.ok ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-current" />
              {data.health.ok ? `WP OK · ${String(data.health.latencyMs)}ms` : 'WP indisponible'}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm">
                Sync globale :
                <span
                  className={
                    data.wpSyncEnabled
                      ? 'font-semibold text-green-700'
                      : 'font-semibold text-gray-500'
                  }
                >
                  {data.wpSyncEnabled ? ' Activée' : ' Désactivée'}
                </span>
              </span>
              <button
                onClick={() => {
                  void handleToggle()
                }}
                disabled={toggleLoading}
                className="rounded border px-3 py-1 text-sm hover:bg-gray-50 disabled:opacity-50"
              >
                {toggleLoading ? '…' : data.wpSyncEnabled ? 'Désactiver' : 'Activer'}
              </button>
            </div>
          </div>

          <div className="mb-6 flex flex-wrap gap-4">
            <WpSyncKpi label="Succès (7j)" value={data.kpis.success} color="#065f46" />
            <WpSyncKpi label="Échecs (7j)" value={data.kpis.failure} color="#991b1b" />
            <WpSyncKpi label="Ignorés (7j)" value={data.kpis.skipped} color="#6b7280" />
          </div>

          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">File d&apos;attente (50 dernières)</h2>
            <button
              onClick={() => {
                void handleRetryAll()
              }}
              disabled={retryLoading}
              className="rounded bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {retryLoading ? 'Retry en cours…' : 'Retry tous les failed'}
            </button>
          </div>

          <div className="rounded border bg-white">
            <WpSyncQueueTable docs={data.queue} />
          </div>
        </>
      ) : null}
    </div>
  )
}
