import Link from 'next/link'

import type { Demarche, DemarcheAudience } from '../../lib/demarches/schema'

import { DemarcheIcon } from './demarche-icon'

export interface DemarcheCardProps {
  demarche: Pick<
    Demarche,
    'slug' | 'titre' | 'sousTitre' | 'icone' | 'audience' | 'urgence' | 'delaiTypique'
  >
  /** Couleur de fond de la carte (ex: "var(--c-bleu-soft)"). */
  bgColor?: string
  /** Couleur d'accent de la carte (icône, audience, etc.). */
  fgColor?: string
  paroisseSlug?: string | null
  /** Tel d'urgence à afficher en badge pour les démarches `urgent`. */
  urgencyPhone?: string | null
}

const AUDIENCE_LABEL: Record<DemarcheAudience, string> = {
  enfant: 'Tous âges',
  adolescent: 'Ados & adultes',
  adulte: 'Adultes',
  famille: 'Familles',
  endeuilles: 'Famille endeuillée',
  curieux: 'Tous bienvenus',
  tous: 'À tout moment',
}

export function DemarcheCard({
  demarche,
  bgColor = 'var(--c-neutral-100)',
  fgColor = 'var(--c-secondary)',
  paroisseSlug,
  urgencyPhone: _urgencyPhone,
}: DemarcheCardProps) {
  const href = paroisseSlug
    ? `/demarches/${demarche.slug}?paroisse=${encodeURIComponent(paroisseSlug)}`
    : `/demarches/${demarche.slug}`

  const isUrgent = demarche.urgence === 'urgent'
  const audienceLabel = demarche.audience.map((a) => AUDIENCE_LABEL[a]).join(', ')

  const ariaLabel = `Démarche : ${demarche.titre}. ${demarche.sousTitre}.`

  return (
    <article
      style={{
        padding: 14,
        borderRadius: 'var(--r-3)',
        background: 'var(--c-surface)',
        border: '1px solid var(--c-border)',
        boxShadow: 'var(--sh-1)',
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
        position: 'relative',
      }}
    >
      {/* Icon cell — la teinte vit ici, pas sur la row (direction A) */}
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 'var(--r-3)',
          background: bgColor,
          color: fgColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
        aria-hidden="true"
      >
        <DemarcheIcon name={demarche.icone} />
      </div>

      {/* Text block */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 16,
              fontWeight: 500,
              color: 'var(--c-text)',
            }}
          >
            {demarche.titre}
          </span>
          {isUrgent ? (
            <span
              className="badge"
              style={{ background: 'var(--c-urgent)', color: '#fff' }}
              role="status"
            >
              Urgent
            </span>
          ) : null}
        </div>
        <div
          style={{
            fontSize: 12.5,
            color: 'var(--c-text-muted)',
            marginTop: 3,
            lineHeight: 1.4,
          }}
        >
          {demarche.sousTitre}
        </div>
        <div
          style={{
            fontSize: 10.5,
            color: fgColor,
            marginTop: 6,
            fontWeight: 500,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          {audienceLabel}
        </div>
      </div>

      {/* Chevron */}
      <svg
        width={16}
        height={16}
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--c-text-faint)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ flexShrink: 0, alignSelf: 'center' }}
        aria-hidden="true"
      >
        <path d="m9 6 6 6-6 6" />
      </svg>

      {/* Full-card link overlay */}
      <Link
        href={href}
        aria-label={ariaLabel}
        style={{ position: 'absolute', inset: 0, borderRadius: 'var(--r-3)' }}
      >
        <span className="sr-only">{ariaLabel}</span>
      </Link>
    </article>
  )
}
