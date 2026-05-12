'use client'

import { useCallback, useState } from 'react'
import { Copy, ExternalLink } from 'lucide-react'
import type { Paroisse } from '@/payload-types'

interface PublicSectionProps {
  paroisses: Paroisse[]
}

function CalendarCard({
  name,
  color,
  url,
  type,
}: {
  name: string
  color?: string | null
  url: string
  type: 'paroisse' | 'liturgique'
}) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch {
      // ignore
    }
  }, [url])

  const webcalUrl = url.replace(/^https?:\/\//, 'webcal://')
  const ariaLabel =
    type === 'paroisse'
      ? `Copier l'URL du calendrier paroisse ${name}`
      : "Copier l'URL du calendrier liturgique"

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex items-center gap-3">
        <div
          className="h-3 w-3 shrink-0 rounded-full"
          style={{ backgroundColor: color ?? '#888' }}
          aria-hidden="true"
        />
        <h3 className="font-medium text-[var(--color-text-primary)]">{name}</h3>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label={ariaLabel}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-surface-hover)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-border)]"
        >
          <Copy size={14} aria-hidden="true" />
          {copied ? 'Copié !' : 'Copier le lien'}
        </button>
        <a
          href={webcalUrl}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-[var(--color-background)] transition-opacity hover:opacity-90"
        >
          <ExternalLink size={14} aria-hidden="true" />
          Ajouter à mon agenda
        </a>
      </div>

      <div className="relative">
        <input
          readOnly
          value={url}
          onFocus={(e) => {
            e.target.select()
          }}
          aria-label={`URL du calendrier ${name}`}
          className="w-full rounded-lg bg-[var(--color-surface-hover)] px-3 py-2 text-xs text-[var(--color-text-primary)]/80 outline-none"
        />
      </div>

      {copied ? (
        <span aria-live="polite" className="sr-only">
          URL copiée
        </span>
      ) : null}
    </div>
  )
}

export function PublicSection({ paroisses }: PublicSectionProps) {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {paroisses.map((p) => (
        <CalendarCard
          key={p.slug}
          name={p.nomCourt ?? p.nom}
          color={p.couleur}
          url={`${baseUrl}/api/calendar/${p.slug}.ics`}
          type="paroisse"
        />
      ))}
      <CalendarCard
        name="Calendrier liturgique de l'Église"
        color="#D4AF37"
        url={`${baseUrl}/api/calendar/liturgique.ics`}
        type="liturgique"
      />
    </div>
  )
}
