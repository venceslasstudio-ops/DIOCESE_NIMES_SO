'use client'

import { useEffect } from 'react'

import { SettingsShell } from '@/components/parametres/settings-shell'

export const dynamic = 'force-dynamic'

interface Params {
  jobId: string
}

export default function ExportDownloadPage({ params }: { params: Promise<Params> }) {
  useEffect(() => {
    void params.then(({ jobId }) => {
      window.location.href = `/api/account/export/${jobId}/download`
    })
  }, [params])

  return (
    <SettingsShell title="Exporter mes données" subtitle="Téléchargement">
      <p className="text-sm text-[var(--color-text-primary)]/60">
        {"Si l'export est prêt, le téléchargement démarrera automatiquement."}
      </p>
      <p className="mt-4 text-sm text-[var(--color-text-primary)]/60">Redirection…</p>
    </SettingsShell>
  )
}
