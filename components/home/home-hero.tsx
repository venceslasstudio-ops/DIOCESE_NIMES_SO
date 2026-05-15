import type { Paroisse } from '../../payload-types'
import type { NextMassInfo, CouleurLiturgique } from '../../lib/horaires/types'
import { LiturgPill } from '../design-system/primitives'
import { HomeHeroCountdown } from './home-hero-countdown'

interface HomeHeroProps {
  paroisse: Paroisse
  /** kept for type-compat with page.tsx caller */
  user?: unknown
  initialNextMass: NextMassInfo | null
  isIOS?: boolean
}

/**
 * Map a paroisse slug to its CSS custom property name.
 * Slugs stored in DB: 'bethleem', 'notre-dame-des-enfants', 'caissargues',
 * 'saint-pierre', 'saint-cesaire'.
 */
function paroisseCssProp(slug: string): string {
  switch (slug) {
    case 'bethleem':
      return 'var(--p-bethleem)'
    case 'notre-dame-des-enfants':
    case 'nde':
      return 'var(--p-nde)'
    case 'caissargues':
      return 'var(--p-caissargues)'
    case 'saint-pierre':
    case 'stpierre':
      return 'var(--p-stpierre)'
    case 'saint-cesaire':
    case 'stcesaire':
      return 'var(--p-stcesaire)'
    default:
      return 'var(--c-secondary)'
  }
}

/**
 * Map a paroisse slug to the short display name for the pill.
 */
function paroisseShortName(nom: string, slug: string): string {
  switch (slug) {
    case 'notre-dame-des-enfants':
    case 'nde':
      return 'NDE'
    case 'saint-pierre':
    case 'stpierre':
      return 'St-Pierre'
    case 'saint-cesaire':
    case 'stcesaire':
      return 'St-Césaire'
    default:
      return nom
  }
}

/**
 * Convert a couleurLiturgique string to a LiturgPill couleur prop.
 * The NextMassInfo type uses 'vert' | 'violet' | 'blanc' | 'rouge' | 'rose' | 'noir'.
 * LiturgPill accepts 'vert' | 'blanc' | 'rouge' | 'violet' | 'rose' | 'or'.
 * 'noir' → fallback to 'violet' (used outside ordinary time, e.g. All Souls).
 */
function toLiturgPillCouleur(
  c: CouleurLiturgique | null | undefined,
): 'vert' | 'blanc' | 'rouge' | 'violet' | 'rose' | 'or' {
  if (!c) return 'vert'
  switch (c) {
    case 'vert':
      return 'vert'
    case 'blanc':
      return 'blanc'
    case 'rouge':
      return 'rouge'
    case 'violet':
      return 'violet'
    case 'rose':
      return 'rose'
    case 'noir':
      return 'violet'
    default:
      return 'vert'
  }
}

/** Format the next-mass datetime as "Jour · HH h MM". */
function formatMassLabel(iso: string): string {
  const date = new Date(iso)
  const dayName = date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    timeZone: 'Europe/Paris',
  })
  const timeStr = date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Europe/Paris',
  })
  // format "09:00" → "9 h 00"
  const [h, m] = timeStr.split(':')
  const formattedTime = `${String(parseInt(h ?? '0', 10))} h ${m ?? '00'}`
  const day = (dayName.charAt(0).toUpperCase() + dayName.slice(1)).split(' ')[0] ?? dayName
  return `${day} · ${formattedTime}`
}

export function HomeHero({ paroisse, initialNextMass, isIOS }: HomeHeroProps) {
  const paroisseColor = paroisseCssProp(paroisse.slug)
  const paroisseDisplay = paroisseShortName(paroisse.nom, paroisse.slug)
  const liturgPillCouleur = toLiturgPillCouleur(initialNextMass?.couleurLiturgique)

  return (
    <div
      style={{
        margin: '14px 16px 0',
        padding: 18,
        borderRadius: 'var(--r-5)',
        background: `linear-gradient(160deg, color-mix(in srgb, ${paroisseColor} 12%, var(--c-surface)) 0%, var(--c-surface) 80%)`,
        border: '1px solid var(--c-border)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top row: paroisse pill + liturgical season pill */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 'var(--r-pill)',
            background: 'rgba(255,255,255,0.7)',
            fontSize: 12,
            fontWeight: 500,
            color: 'var(--c-text-secondary)',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: paroisseColor,
              flexShrink: 0,
            }}
          />
          {paroisseDisplay}
        </span>
        <LiturgPill couleur={liturgPillCouleur} label={liturgPillCouleur} />
      </div>

      {/* "Prochaine messe" label */}
      <div
        style={{
          fontSize: 12,
          color: 'var(--c-text-muted)',
          fontWeight: 500,
        }}
      >
        Prochaine messe
      </div>

      {/* Mass time display */}
      <div
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 26,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacing: '-0.02em',
          color: 'var(--c-text)',
          marginTop: 2,
        }}
        aria-live="polite"
      >
        {initialNextMass ? formatMassLabel(initialNextMass.dateTime) : 'Horaires indisponibles'}
      </div>

      {/* Address row */}
      {initialNextMass?.paroisseAdresse ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            marginTop: 8,
            fontSize: 13.5,
            color: 'var(--c-text-secondary)',
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ flexShrink: 0, color: 'var(--c-text-muted)' }}
            aria-hidden="true"
          >
            <path d="M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" />
            <circle cx="12" cy="9" r="2.5" />
          </svg>
          {initialNextMass.paroisseAdresse}
        </div>
      ) : null}

      {/* Bottom bloc: live countdown + saint du jour */}
      <div
        style={{
          marginTop: 14,
          padding: '10px 12px',
          background: 'rgba(122,158,126,0.12)',
          borderRadius: 'var(--r-2)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <HomeHeroCountdown initial={initialNextMass} isIOS={isIOS} />
      </div>
    </div>
  )
}
