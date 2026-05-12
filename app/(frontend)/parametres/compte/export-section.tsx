'use client'

import React, { useState } from 'react'
import { Download, FileArchive } from 'lucide-react'

interface ExportSectionProps {
  lastJob?: { id: string | number; status: string; expiresAt?: string } | null
}

export function ExportSection({ lastJob }: ExportSectionProps) {
  const deriveStatus = (job: typeof lastJob): 'idle' | 'queued' | 'ready' => {
    if (!job) return 'idle'
    if (job.status === 'ready') {
      if (job.expiresAt && new Date(job.expiresAt) < new Date()) return 'idle'
      return 'ready'
    }
    if (job.status === 'queued' || job.status === 'running') return 'queued'
    return 'idle'
  }

  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<'idle' | 'queued' | 'ready'>(deriveStatus(lastJob))
  const [jobId, setJobId] = useState<string | null>(lastJob ? String(lastJob.id) : null)

  const requestExport = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/account/export/request', { method: 'POST' })
      const data = (await res.json()) as { jobId?: string; status?: string; error?: string }
      if (res.ok && data.jobId) {
        setJobId(data.jobId)
        setStatus(data.status === 'ready' ? 'ready' : 'queued')
      } else {
        alert(data.error ?? 'Erreur')
      }
    } catch {
      alert('Erreur réseau')
    } finally {
      setLoading(false)
    }
  }

  const download = () => {
    if (!jobId) return
    window.location.href = `/api/account/export/${jobId}/download`
  }

  return (
    <section aria-labelledby="export-heading">
      <h2
        id="export-heading"
        className="mb-4 text-xl font-semibold text-[var(--color-text-primary)]"
      >
        Mes données
      </h2>
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <div className="mb-4 flex items-center gap-3">
          <FileArchive size={24} className="text-[var(--color-primary)]" aria-hidden="true" />
          <div>
            <p className="font-medium text-[var(--color-text-primary)]">Exporter mes données</p>
            <p className="text-sm text-[var(--color-text-primary)]/60">
              {status === 'idle' ? 'Pas encore demandé' : null}
              {status === 'queued' ? 'En préparation (≈ 1 min)' : null}
              {status === 'ready' ? 'Prêt à télécharger' : null}
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          {status !== 'ready' ? (
            <button
              onClick={() => {
                void requestExport()
              }}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Envoi…' : 'Demander un export'}
            </button>
          ) : null}
          {status === 'ready' && jobId ? (
            <>
              <button
                onClick={download}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
              >
                <Download size={16} aria-hidden="true" />
                Télécharger
              </button>
              <button
                onClick={() => {
                  void requestExport()
                }}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text-primary)] transition hover:bg-[var(--color-surface-hover)] disabled:opacity-50"
              >
                Nouvelle demande
              </button>
            </>
          ) : null}
        </div>
      </div>
    </section>
  )
}
