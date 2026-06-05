import type { Paroisse } from '../../payload-types'
import type { NextMassInfo, CouleurLiturgique } from '../../lib/horaires/types'
import { HomeHeroCountdown } from './home-hero-countdown'

interface HomeHeroProps {
  paroisse: Paroisse
  initialNextMass: NextMassInfo | null
  isIOS?: boolean
}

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
      return 'var(--c-tertiary)'
  }
}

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

/** Map the liturgical color to its display dot color and the FR label. */
function liturgicalDisplay(c: CouleurLiturgique | null | undefined): {
  color: string
  label: string
} {
  switch (c) {
    case 'vert':
      return { color: 'var(--c-success)', label: 'Temps ordinaire' }
    case 'blanc':
      return { color: '#f3eada', label: 'Blanc' }
    case 'rouge':
      return { color: 'var(--c-rouge)', label: 'Rouge' }
    case 'violet':
      return { color: 'var(--c-violet)', label: 'Violet' }
    case 'rose':
      return { color: 'var(--c-rose)', label: 'Rose' }
    case 'noir':
      return { color: '#262c28', label: 'Noir' }
    default:
      return { color: 'var(--c-success)', label: 'Temps ordinaire' }
  }
}

/**
 * Format the mass datetime as two parts: day name and time.
 * The hero renders the time in an ochre italic display, so we expose
 * the split rather than a single string.
 */
function formatMassParts(iso: string): { day: string; time: string } {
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
  const [h, m] = timeStr.split(':')
  const time = `${String(parseInt(h ?? '0', 10))} h ${m ?? '00'}`
  const day = (dayName.charAt(0).toUpperCase() + dayName.slice(1)).split(' ')[0] ?? dayName
  return { day, time }
}

export function HomeHero({ paroisse, initialNextMass, isIOS }: HomeHeroProps) {
  const paroisseTint = paroisseCssProp(paroisse.slug)
  const paroisseDisplay = paroisseShortName(paroisse.nom, paroisse.slug)
  const liturg = liturgicalDisplay(initialNextMass?.couleurLiturgique)
  const massParts = initialNextMass ? formatMassParts(initialNextMass.dateTime) : null

  return (
    <div
      style={{
        margin: '14px 16px 0',
        padding: '24px 22px 22px',
        borderRadius: 'var(--r-6)',
        // Deep-sage spine + parish-tinted warm radial top-right + cool sage-tertiary
        // radial bottom-left. The parish hue carries territorial identity in a
        // subtle glow without breaking the Restrained color strategy.
        background: `
          radial-gradient(circle at 100% 0%, color-mix(in srgb, ${paroisseTint} 55%, transparent) 0%, transparent 55%),
          radial-gradient(circle at 0% 110%, color-mix(in srgb, var(--c-tertiary) 50%, transparent) 0%, transparent 50%),
          var(--c-secondary)
        `,
        color: 'var(--c-neutral-50)',
        boxShadow: 'var(--sh-hero)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Eyebrow + liturgical chip on a single row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 14,
        }}
      >
        <span
          className="text-label"
          style={{
            color: 'color-mix(in srgb, var(--c-neutral-50) 78%, transparent)',
            letterSpacing: '0.14em',
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          Prochaine messe
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 'var(--r-pill)',
            background: 'rgba(255,255,255,0.10)',
            border: '1px solid rgba(255,255,255,0.18)',
            fontSize: 11,
            fontWeight: 500,
            color: 'color-mix(in srgb, var(--c-neutral-50) 90%, transparent)',
            letterSpacing: '0.02em',
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: liturg.color,
              flexShrink: 0,
            }}
            aria-hidden="true"
          />
          {liturg.label}
        </span>
      </div>

      {/* Mass time display — the editorial moment */}
      {massParts ? (
        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontWeight: 500,
            fontSize: 'clamp(34px, 9vw, 44px)',
            lineHeight: 1.0,
            letterSpacing: '-0.025em',
            color: 'var(--c-neutral-50)',
            margin: 0,
            textWrap: 'balance',
          }}
          aria-live="polite"
        >
          {massParts.day}{' '}
          <span
            style={{
              fontStyle: 'italic',
              color: 'var(--c-or)',
            }}
          >
            {massParts.time}
          </span>
        </h1>
      ) : (
        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontWeight: 500,
            fontSize: 'clamp(26px, 6.5vw, 34px)',
            lineHeight: 1.05,
            letterSpacing: '-0.02em',
            color: 'color-mix(in srgb, var(--c-neutral-50) 75%, transparent)',
            margin: 0,
            fontStyle: 'italic',
          }}
        >
          Horaires en cours de mise à jour
        </h1>
      )}

      {/* Meta row: address pill (with the parish identifier) + countdown italic */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px 12px',
          marginTop: 14,
          fontSize: 13.5,
          color: 'color-mix(in srgb, var(--c-neutral-50) 85%, transparent)',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontWeight: 500,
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
            style={{ flexShrink: 0, opacity: 0.75 }}
            aria-hidden="true"
          >
            <path d="M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" />
            <circle cx="12" cy="9" r="2.5" />
          </svg>
          <span aria-label={`Paroisse ${paroisse.nom}`}>
            {initialNextMass?.paroisseAdresse ?? `Église de ${paroisseDisplay}`}
          </span>
        </span>
        <span
          aria-hidden="true"
          style={{
            width: 3,
            height: 3,
            borderRadius: '50%',
            background: 'color-mix(in srgb, var(--c-neutral-50) 50%, transparent)',
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontFamily: 'var(--ff-display)',
            fontStyle: 'italic',
            fontSize: 14,
            color: 'var(--c-or)',
          }}
        >
          <HomeHeroCountdown initial={initialNextMass} isIOS={isIOS} variant="hero" />
        </span>
      </div>
    </div>
  )
}
