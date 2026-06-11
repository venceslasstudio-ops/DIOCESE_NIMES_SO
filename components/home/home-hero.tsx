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

/** Couleur liturgique → dot + libellé FR (dot décoratif, libellé encre). */
function liturgicalDisplay(c: CouleurLiturgique | null | undefined): {
  color: string
  label: string
} {
  switch (c) {
    case 'vert':
      return { color: 'var(--c-success)', label: 'Temps ordinaire' }
    case 'blanc':
      return { color: '#d8c47a', label: 'Blanc' }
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
 * Hero "Prochaine messe" — l'aurora signature du design Ollio (DESIGN.md B6) :
 * bande full-bleed multicolore fondue vers le blanc, display géant encre avec
 * l'heure en accent serif italique, chip liturgique glass, CTA marine.
 * Le texte est posé sur la moitié basse (zone claire du gradient).
 */
export function HomeHero({ paroisse, initialNextMass, isIOS }: HomeHeroProps) {
  const paroisseDisplay = paroisseShortName(paroisse.nom, paroisse.slug)
  const liturg = liturgicalDisplay(initialNextMass?.couleurLiturgique)
  const massParts = initialNextMass ? formatMassParts(initialNextMass.dateTime) : null

  return (
    <section
      className="aurora"
      aria-label="Prochaine messe"
      style={{
        /* Full-bleed : échappe au bound 1120px de #main-content */
        width: '100vw',
        marginLeft: 'calc(50% - 50vw)',
      }}
    >
      <div
        style={{
          maxWidth: 1120,
          marginInline: 'auto',
          padding: 'clamp(72px, 12vw, 132px) 20px clamp(40px, 6vw, 72px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 18,
        }}
      >
        {/* Chip liturgique glass */}
        <span
          className="glass"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '7px 14px',
            borderRadius: 'var(--r-pill)',
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--c-text)',
            letterSpacing: '0.01em',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: liturg.color,
              flexShrink: 0,
            }}
            aria-hidden="true"
          />
          Prochaine messe · {liturg.label}
        </span>

        {/* Display géant — l'heure en accent serif italique */}
        {massParts ? (
          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontWeight: 600,
              fontSize: 'clamp(44px, 9vw, 88px)',
              lineHeight: 0.98,
              letterSpacing: '-0.04em',
              color: 'var(--c-tertiary)',
              margin: 0,
              textWrap: 'balance',
            }}
            aria-live="polite"
          >
            {massParts.day} <span className="accent-serif">{massParts.time}</span>
          </h1>
        ) : (
          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontWeight: 600,
              fontSize: 'clamp(34px, 7vw, 56px)',
              lineHeight: 1.02,
              letterSpacing: '-0.035em',
              color: 'var(--c-text-secondary)',
              margin: 0,
            }}
          >
            Horaires en cours de <span className="accent-serif">mise à jour</span>
          </h1>
        )}

        {/* Lieu + countdown */}
        <p
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px 14px',
            margin: 0,
            fontSize: 15.5,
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
              width: 4,
              height: 4,
              borderRadius: '50%',
              background: 'var(--c-text-faint)',
              flexShrink: 0,
            }}
          />
          <span style={{ fontWeight: 600, color: 'var(--c-text)' }}>
            <HomeHeroCountdown initial={initialNextMass} isIOS={isIOS} variant="hero" />
          </span>
        </p>

        {/* CTA — bouton marine + lien */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            marginTop: 6,
          }}
        >
          <Link href={`/paroisses/${paroisse.slug}`} className="btn btn-primary">
            Voir les horaires
          </Link>
          <Link href="/prier" className="btn btn-on-dark" style={{ boxShadow: 'var(--sh-1)' }}>
            Lectures du jour
          </Link>
        </div>
      </div>
    </section>
  )
}
