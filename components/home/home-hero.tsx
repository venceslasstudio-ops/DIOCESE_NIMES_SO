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
        {/* A1 — eyebrow déclutterée : « Prochaine messe » en casse normale,
            la saison liturgique passe en chip discret à droite (l'heure reste
            l'info dominante). */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            margin: 0,
          }}
        >
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              letterSpacing: '-0.01em',
              color: 'var(--c-text-secondary)',
            }}
          >
            Prochaine messe
          </span>
          <span
            style={{
              flexShrink: 0,
              fontSize: 11,
              fontWeight: 600,
              padding: '3px 9px',
              borderRadius: 9999,
              background: 'rgba(255,255,255,0.7)',
              color: 'var(--c-text-secondary)',
              border: '1px solid rgba(255,255,255,0.9)',
            }}
          >
            {liturgicalLabel(initialNextMass?.couleurLiturgique)}
          </span>
        </div>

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

        {/* A1 — hiérarchie d'action : 1 seule action primaire (encre) qui
            domine ; « Lectures du jour » passe en lien texte + flèche pour ne
            plus rivaliser visuellement (audit : le visiteur cherche l'horaire). */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '10px 16px',
            marginTop: 16,
          }}
        >
          <Link
            href={`/paroisses/${paroisse.slug}`}
            className="btn btn-primary"
            style={{ padding: '12px 18px', fontSize: 14 }}
          >
            Voir les horaires
          </Link>
          <Link
            href="/prier"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              minHeight: 44,
              fontSize: 14,
              fontWeight: 600,
              color: 'var(--c-text)',
              textDecoration: 'none',
            }}
          >
            Lectures du jour
            <svg
              width={15}
              height={15}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  )
}
