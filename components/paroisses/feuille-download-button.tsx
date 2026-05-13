'use client'

import { useMemo } from 'react'
import { FileText, Download } from 'lucide-react'
import { getFeuilleUrl } from '@/lib/feuille-paroissiale/client'

interface FeuilleDownloadButtonProps {
  paroisseSlug: string
  paroisseNom: string
  weekIso?: string
  byteSize?: number
  generatedAt?: string
}

function formatFileSize(bytes?: number): string {
  if (bytes == null) return ''
  if (bytes < 1024) return `${String(bytes)} o`
  if (bytes < 1024 * 1024) return `${String(Math.round(bytes / 1024))} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

function formatWeekLabel(weekIso?: string): string {
  if (!weekIso) return 'la semaine en cours'
  const match = new RegExp('^(\\d{4})-W(\\d{2})$').exec(weekIso)
  if (!match) return `la semaine ${weekIso}`
  const year = Number(match[1])
  const week = Number(match[2])
  // 4 janvier est toujours en semaine 1 (ISO 8601)
  const jan4 = new Date(Date.UTC(year, 0, 4))
  const jan4Day = jan4.getUTCDay() || 7 // 1=Mon ... 7=Sun
  const week1Monday = new Date(jan4.getTime() - (jan4Day - 1) * 86400000)
  const monday = new Date(week1Monday.getTime() + (week - 1) * 7 * 86400000)
  const formatted = monday.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
  })
  return `la semaine du ${formatted}`
}

export function FeuilleDownloadButton({
  paroisseSlug,
  paroisseNom,
  weekIso,
  byteSize,
  generatedAt,
}: FeuilleDownloadButtonProps) {
  const viewUrl = useMemo(() => getFeuilleUrl(paroisseSlug, weekIso), [paroisseSlug, weekIso])
  const downloadUrl = useMemo(
    () => getFeuilleUrl(paroisseSlug, weekIso, { download: true }),
    [paroisseSlug, weekIso],
  )

  const sizeLabel = formatFileSize(byteSize)
  const weekLabel = formatWeekLabel(weekIso)
  const ariaLabel = `Télécharger la feuille paroissiale de ${paroisseNom} pour ${weekLabel}`

  const dateLabel = generatedAt
    ? new Date(generatedAt).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null

  return (
    <div className="bg-card border-border rounded-xl border p-4">
      <div className="flex items-center gap-3">
        <div className="bg-primary/10 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
          <FileText className="text-primary h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">Feuille paroissiale</p>
          <p className="text-muted-foreground text-xs">
            {dateLabel ? `Générée le ${dateLabel}` : weekLabel}
            {sizeLabel ? ` · PDF · ${sizeLabel}` : null}
          </p>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <a
          href={viewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:bg-primary/5 inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-current px-3 py-2 text-sm font-medium transition-colors"
          aria-label={ariaLabel}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Lire
        </a>
        <a
          href={downloadUrl}
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
          aria-label={`${ariaLabel} (téléchargement)`}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Télécharger
        </a>
      </div>
    </div>
  )
}
