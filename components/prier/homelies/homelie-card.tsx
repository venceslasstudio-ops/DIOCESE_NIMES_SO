import Link from 'next/link'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Headphones, FileText, ChevronRight } from 'lucide-react'

import type { Homelie } from '../../../payload-types'
import { paroisseColor } from '../../../lib/paroisses/colors'

interface Props {
  homelie: Homelie
  showParoisse?: boolean
}

function pretreInitials(pretre: string): string {
  const cleaned = pretre.replace(/^(P[èe]re|P\.|Abbé|Mgr|Diacre)\s+/i, '').trim()
  const parts = cleaned.split(/\s+/).filter(Boolean)
  const letters =
    (parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')
  return letters.toUpperCase() || cleaned.slice(0, 2).toUpperCase()
}

function paroisseOf(homelie: Homelie): { nom: string; color: string | null } {
  if (typeof homelie.paroisse === 'object') {
    return { nom: homelie.paroisse.nom, color: paroisseColor(homelie.paroisse.slug) }
  }
  return { nom: '', color: null }
}

function FormatChips({ hasAudio, hasTranscript }: { hasAudio: boolean; hasTranscript: boolean }) {
  return (
    <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
      {hasAudio ? (
        <span className="prier-chip">
          <Headphones size={12} strokeWidth={2} aria-hidden="true" /> Audio
        </span>
      ) : null}
      {hasTranscript ? (
        <span className="prier-chip">
          <FileText size={12} strokeWidth={2} aria-hidden="true" /> Texte
        </span>
      ) : null}
    </span>
  )
}

/** Carte « à la une » (dernière homélie) — pleine largeur, avatar prêtre coloré
 *  par paroisse, format en chips. Casse le card-slop (A2, audit). */
export function HomelieFeatured({ homelie, showParoisse }: Props) {
  const dateFormatted = format(new Date(homelie.date), 'd MMMM yyyy', { locale: fr })
  const { nom: paroisseName, color } = paroisseOf(homelie)
  const hasAudio = Boolean(homelie.audio)
  const hasTranscript = Boolean(
    homelie.transcript && typeof homelie.transcript === 'object' && 'root' in homelie.transcript,
  )

  return (
    <article
      className="tap"
      style={{
        position: 'relative',
        display: 'flex',
        gap: 16,
        padding: 20,
        borderRadius: 16,
        background: 'var(--c-surface)',
        border: '1px solid var(--c-border)',
        boxShadow: 'var(--sh-1)',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          flexShrink: 0,
          width: 52,
          height: 52,
          borderRadius: 9999,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 17,
          fontWeight: 600,
          color: '#fff',
          background: color ?? 'var(--c-primary)',
        }}
      >
        {pretreInitials(homelie.pretre)}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-text-secondary)' }}>
            Dernière homélie
          </span>
          <FormatChips hasAudio={hasAudio} hasTranscript={hasTranscript} />
        </div>
        <h3
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 'clamp(20px, 5vw, 24px)',
            fontWeight: 500,
            lineHeight: 1.15,
            letterSpacing: '-0.015em',
            color: 'var(--c-text)',
            margin: '8px 0 0',
            textWrap: 'balance',
          }}
        >
          <Link
            href={`/prier/homelies/${homelie.slug ?? ''}`}
            style={{ color: 'inherit', textDecoration: 'none' }}
            className="before:absolute before:inset-0"
          >
            {homelie.titre}
          </Link>
        </h3>
        <p style={{ fontSize: 13.5, color: 'var(--c-text-muted)', margin: '8px 0 0' }}>
          {homelie.pretre} · {dateFormatted}
          {showParoisse && paroisseName ? ` · ${paroisseName}` : ''}
        </p>
      </div>
    </article>
  )
}

/** Rangée compacte (table des matières des archives). */
export function HomelieRow({ homelie, showParoisse }: Props) {
  const dateFormatted = format(new Date(homelie.date), 'd MMM yyyy', { locale: fr })
  const { nom: paroisseName, color } = paroisseOf(homelie)
  const hasAudio = Boolean(homelie.audio)
  const hasTranscript = Boolean(
    homelie.transcript && typeof homelie.transcript === 'object' && 'root' in homelie.transcript,
  )

  return (
    <article
      className="tap"
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '14px 14px',
        borderRadius: 12,
        background: 'var(--c-surface)',
        border: '1px solid var(--c-divider)',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          flexShrink: 0,
          width: 8,
          height: 8,
          borderRadius: 9999,
          background: color ?? 'var(--c-text-faint)',
        }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3
          style={{
            fontSize: 15,
            fontWeight: 600,
            lineHeight: 1.3,
            color: 'var(--c-text)',
            margin: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          <Link
            href={`/prier/homelies/${homelie.slug ?? ''}`}
            style={{ color: 'inherit', textDecoration: 'none' }}
            className="before:absolute before:inset-0"
          >
            {homelie.titre}
          </Link>
        </h3>
        <p style={{ fontSize: 12.5, color: 'var(--c-text-muted)', margin: '3px 0 0' }}>
          {homelie.pretre} · {dateFormatted}
          {showParoisse && paroisseName ? ` · ${paroisseName}` : ''}
        </p>
      </div>
      <span
        style={{ display: 'inline-flex', gap: 6, alignItems: 'center', flexShrink: 0 }}
        aria-hidden="true"
      >
        {hasAudio ? <Headphones size={15} strokeWidth={2} color="var(--c-text-muted)" /> : null}
        {hasTranscript ? <FileText size={15} strokeWidth={2} color="var(--c-text-muted)" /> : null}
        <ChevronRight size={16} color="var(--c-text-faint)" />
      </span>
    </article>
  )
}

/** Carte grille (conservée pour compat éventuelle). */
export function HomelieCard({ homelie, showParoisse }: Props) {
  return <HomelieRow homelie={homelie} showParoisse={showParoisse} />
}
