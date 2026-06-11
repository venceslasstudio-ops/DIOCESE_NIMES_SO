import Link from 'next/link'

import type { Paroisse } from '../../payload-types'
import type { NextMassInfo, CouleurLiturgique } from '../../lib/horaires/types'
import { HomeHeroCountdown } from './home-hero-countdown'

interface HomeHeroProps {
  paroisse: Paroisse
  initialNextMass: NextMassInfo | null
  isIOS?: boolean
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

function liturgicalLabel(c: CouleurLiturgique | null | undefined): string {
  switch (c) {
    case 'blanc':
      return 'Fête'
    case 'rouge':
      return 'Rouge'
    case 'violet':
      return 'Violet'
    case 'rose':
      return 'Rose'
    default:
      return 'Temps ordinaire'
  }
}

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
  const time = `${String(parseInt(h ?? '0', 10))}h${m ?? '00'}`
  const day = (dayName.charAt(0).toUpperCase() + dayName.slice(1)).split(' ')[0] ?? dayName
  return { day, time }
}

/**
 * Carte hero « Prochaine messe » v3 (direction A) — l'aurora signature en
 * carte compacte arrondie sur fond blanc (plus de poster full-bleed).
 * Display 40px, heure en accent serif italique, CTA encre.
 */
export function HomeHero({ paroisse, initialNextMass, isIOS }: HomeHeroProps) {
  const paroisseDisplay = paroisseShortName(paroisse.nom, paroisse.slug)
  const massParts = initialNextMass ? formatMassParts(initialNextMass.dateTime) : null

  return (
    <section aria-label="Prochaine messe" style={{ padding: '4px 16px 0' }}>
      <div
        style={{
          borderRadius: 20,
          overflow: 'hidden',
          position: 'relative',
          padding: '22px 18px 18px',
          background: `
            radial-gradient(circle at -10% 0%, rgba(0, 148, 255, 0.85) 0%, transparent 38%),
            radial-gradient(circle at 45% -10%, rgb(255, 239, 40) 0%, transparent 50%),
            radial-gradient(circle at 105% 0%, rgba(255, 24, 90, 0.75) 0%, transparent 48%),
            radial-gradient(circle at 80% 60%, rgba(255, 175, 0, 0.5) 0%, transparent 55%),
            linear-gradient(180deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.92) 78%, #ffffff 100%)
          `,
          boxShadow: 'var(--sh-1)',
        }}
      >
        <p
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--c-text-secondary)',
            opacity: 0.85,
            margin: 0,
          }}
        >
          Prochaine messe · {liturgicalLabel(initialNextMass?.couleurLiturgique)}
        </p>

        {massParts ? (
          <h2
            style={{
              fontFamily: 'var(--ff-display)',
              fontWeight: 700,
              fontSize: 'clamp(34px, 9vw, 44px)',
              lineHeight: 1,
              letterSpacing: '-0.04em',
              color: 'var(--c-tertiary)',
              margin: '6px 0 0',
            }}
            aria-live="polite"
          >
            {massParts.day} <span className="accent-serif">{massParts.time}</span>
          </h2>
        ) : (
          <h2
            style={{
              fontFamily: 'var(--ff-display)',
              fontWeight: 650,
              fontSize: 24,
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
              color: 'var(--c-text-secondary)',
              margin: '6px 0 0',
            }}
          >
            Horaires en cours de mise à jour
          </h2>
        )}

        <p
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '4px 10px',
            margin: '8px 0 0',
            fontSize: 13.5,
            fontWeight: 500,
            color: 'var(--c-text-secondary)',
          }}
        >
          <span aria-label={`Paroisse ${paroisse.nom}`}>
            {initialNextMass?.paroisseAdresse ?? `Église de ${paroisseDisplay}`}
          </span>
          <span
            aria-hidden="true"
            style={{
              width: 3,
              height: 3,
              borderRadius: '50%',
              background: 'var(--c-text-faint)',
              flexShrink: 0,
            }}
          />
          <span style={{ fontWeight: 600, color: 'var(--c-text)' }}>
            <HomeHeroCountdown initial={initialNextMass} isIOS={isIOS} variant="hero" />
          </span>
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
          <Link
            href={`/paroisses/${paroisse.slug}`}
            className="btn btn-primary"
            style={{ padding: '11px 16px', fontSize: 13.5 }}
          >
            Voir les horaires
          </Link>
          <Link
            href="/prier"
            className="btn btn-on-dark"
            style={{ padding: '11px 16px', fontSize: 13.5, boxShadow: 'var(--sh-1)' }}
          >
            Lectures du jour
          </Link>
        </div>
      </div>
    </section>
  )
}
