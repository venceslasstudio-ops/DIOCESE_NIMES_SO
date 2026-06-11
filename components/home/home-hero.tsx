import type { Paroisse } from '../../payload-types'
import type { NextMassInfo, CouleurLiturgique } from '../../lib/horaires/types'
import { HomeHeroCountdown } from './home-hero-countdown'

interface HomeHeroProps {
  paroisse: Paroisse
  initialNextMass: NextMassInfo | null
  isIOS?: boolean
}

function paroisseSoftCssProp(slug: string): string {
  switch (slug) {
    case 'bethleem':
      return 'var(--p-bethleem-soft)'
    case 'notre-dame-des-enfants':
    case 'nde':
      return 'var(--p-nde-soft)'
    case 'caissargues':
      return 'var(--p-caissargues-soft)'
    case 'saint-pierre':
    case 'stpierre':
      return 'var(--p-stpierre-soft)'
    case 'saint-cesaire':
    case 'stcesaire':
      return 'var(--p-stcesaire-soft)'
    default:
      return 'var(--c-neutral-100)'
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

/** Couleur liturgique → dot + libellé FR (dot décoratif, libellé encre). */
function liturgicalDisplay(c: CouleurLiturgique | null | undefined): {
  color: string
  label: string
} {
  switch (c) {
    case 'vert':
      return { color: 'var(--c-success)', label: 'Temps ordinaire' }
    case 'blanc':
      return { color: 'var(--c-tertiary)', label: 'Blanc' }
    case 'rouge':
      return { color: 'var(--c-rouge)', label: 'Rouge' }
    case 'violet':
      return { color: 'var(--c-violet)', label: 'Violet' }
    case 'rose':
      return { color: 'var(--c-rose)', label: 'Rose' }
    case 'noir':
      return { color: 'var(--c-text)', label: 'Noir' }
    default:
      return { color: 'var(--c-success)', label: 'Temps ordinaire' }
  }
}

/**
 * Format the mass datetime as two parts: day name and time.
 * The hero renders the time in the action orange, so we expose the split.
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

/**
 * Hero "Prochaine messe" — la card héros du design 2026-06 : gradient border
 * shell lilas/rose en liseré, surface blanche, halos pastels décoratifs
 * (teinte douce de la paroisse + lilas), encre + heure en orange brûlé AAA.
 * Une seule card border-shell par écran (DESIGN.md A6).
 */
export function HomeHero({ paroisse, initialNextMass, isIOS }: HomeHeroProps) {
  const paroisseSoft = paroisseSoftCssProp(paroisse.slug)
  const paroisseDisplay = paroisseShortName(paroisse.nom, paroisse.slug)
  const liturg = liturgicalDisplay(initialNextMass?.couleurLiturgique)
  const massParts = initialNextMass ? formatMassParts(initialNextMass.dateTime) : null

  return (
    <div className="border-shell" style={{ margin: '14px 16px 0', boxShadow: 'var(--sh-2)' }}>
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          background: 'var(--c-surface)',
          padding: '24px 22px 22px',
          color: 'var(--c-text)',
        }}
      >
        {/* Halos pastels décoratifs — teinte paroisse en haut-droite, lilas en bas-gauche */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: `
              radial-gradient(circle at 100% 0%, ${paroisseSoft} 0%, transparent 52%),
              radial-gradient(circle at 0% 115%, #f3e8ff 0%, transparent 48%)
            `,
            pointerEvents: 'none',
          }}
        />

        <div style={{ position: 'relative' }}>
          {/* Eyebrow + chip liturgique sur une seule ligne */}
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
              style={{ color: 'var(--c-text-muted)', fontSize: 11, fontWeight: 600 }}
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
                background: 'rgba(255,255,255,0.7)',
                border: '1px solid var(--c-border)',
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--c-text-secondary)',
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

          {/* L'heure de la messe — le moment éditorial */}
          {massParts ? (
            <h1
              style={{
                fontFamily: 'var(--ff-display)',
                fontWeight: 500,
                fontSize: 'clamp(34px, 9vw, 44px)',
                lineHeight: 1.0,
                letterSpacing: '-0.025em',
                color: 'var(--c-text)',
                margin: 0,
                textWrap: 'balance',
              }}
              aria-live="polite"
            >
              {massParts.day}{' '}
              <span style={{ fontWeight: 600, color: 'var(--c-secondary)' }}>{massParts.time}</span>
            </h1>
          ) : (
            <h1
              style={{
                fontFamily: 'var(--ff-display)',
                fontWeight: 500,
                fontSize: 'clamp(26px, 6.5vw, 34px)',
                lineHeight: 1.05,
                letterSpacing: '-0.02em',
                color: 'var(--c-text-muted)',
                margin: 0,
              }}
            >
              Horaires en cours de mise à jour
            </h1>
          )}

          {/* Meta : adresse + countdown */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '8px 12px',
              marginTop: 14,
              fontSize: 13.5,
              color: 'var(--c-text-secondary)',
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
                background: 'var(--c-neutral-300)',
                flexShrink: 0,
              }}
            />
            <span style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--c-secondary)' }}>
              <HomeHeroCountdown initial={initialNextMass} isIOS={isIOS} variant="hero" />
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
