import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { getEasterDate } from '@/lib/utils/liturgical-calendar'
import { getCurrentLiturgicalSeason } from '@/lib/utils/liturgical-calendar'
import { getParisComponents } from '@/lib/horaires/paris-time'

// ─── Octave detection ─────────────────────────────────────────────────────────
function isInOctave(date: Date): boolean {
  const { year, month, day } = getParisComponents(date)
  const easter = getEasterDate(year)

  // Octave de Pâques : du dimanche de Pâques au dimanche suivant (Pâques + 0..+7)
  const easterTime = easter.getTime()
  const dateTime = new Date(year, month - 1, day).getTime()
  const msDay = 86400000
  if (dateTime >= easterTime && dateTime <= easterTime + 7 * msDay) return true

  // Octave de Noël : 25 déc – 1 jan
  if (month === 12 && day >= 25) return true
  if (month === 1 && day === 1) return true

  return false
}

// ─── Map liturgical season id → LiturgPill couleur ───────────────────────────
type LiturgPillCouleur = 'vert' | 'blanc' | 'rouge' | 'violet' | 'rose' | 'or'

const SEASON_TO_COULEUR: Record<string, LiturgPillCouleur> = {
  avent: 'violet',
  noel: 'blanc',
  careme: 'violet',
  paques: 'blanc',
  ordinaire: 'vert',
}

/* Pill fg colors darkened to achieve WCAG AAA 7:1 against their respective bg */
const PILL_COLORS: Record<LiturgPillCouleur, { bg: string; fg: string; dot: string }> = {
  vert: { bg: '#E3F0DC', fg: '#2b582d', dot: '#3e5b49' },
  blanc: { bg: '#F7F3E8', fg: '#654f1d', dot: '#8a7040' },
  rouge: { bg: '#F6E1DE', fg: '#832c2c', dot: '#8d3c3c' },
  violet: { bg: '#ECE4F4', fg: '#51427b', dot: '#594c8e' },
  rose: { bg: '#FAE4E8', fg: '#733a50', dot: '#81405a' },
  or: { bg: 'var(--c-or-soft)', fg: '#614b1d', dot: '#6a4e20' },
}

interface PrierHeroProps {
  date: Date
}

export function PrierHero({ date }: PrierHeroProps) {
  const season = getCurrentLiturgicalSeason(date)
  const couleur: LiturgPillCouleur = SEASON_TO_COULEUR[season.season] ?? 'vert'
  const pillColors = PILL_COLORS[couleur]
  const octave = isInOctave(date)

  // Formatted date: "Vendredi 15 mai 2026"
  const formattedDate = format(date, 'EEEE d MMMM yyyy', { locale: fr })
  // Capitalise first letter
  const displayDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1)

  return (
    <div
      style={{
        margin: '14px 16px 0',
        padding: '20px 18px',
        borderRadius: 'var(--r-5)',
        background: 'linear-gradient(170deg, #ECF4E5 0%, var(--c-surface) 80%)',
        border: '1px solid var(--c-border)',
      }}
    >
      {/* Micro date */}
      <p
        style={{
          fontSize: 10.5,
          fontWeight: 600,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: 'var(--c-text-muted)',
          margin: 0,
        }}
      >
        {displayDate}
      </p>

      {/* Season display (h2 — page h1 is sr-only "Prier" in page.tsx) */}
      <h2
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 28,
          fontWeight: 600,
          lineHeight: 1.1,
          letterSpacing: '-0.02em',
          color: 'var(--c-text)',
          margin: '4px 0 0',
        }}
      >
        {season.name}
      </h2>

      {/* Pills row */}
      <div style={{ marginTop: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {/* Liturgical colour pill */}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 'var(--r-pill)',
            background: pillColors.bg,
            color: pillColors.fg,
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: pillColors.dot,
              flexShrink: 0,
            }}
          />
          {season.name}
        </span>

        {/* Octave pill — shown only during octave periods */}
        {octave ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              borderRadius: 'var(--r-pill)',
              fontSize: 12,
              fontWeight: 500,
              lineHeight: 1,
              background: 'var(--c-neutral-100)',
              color: 'var(--c-text-secondary)',
              border: '1px solid var(--c-border)',
            }}
          >
            <FlameIcon />
            Octave
          </span>
        ) : null}
      </div>
    </div>
  )
}

function FlameIcon() {
  return (
    <svg
      width={11}
      height={11}
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--c-or)"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
      aria-hidden="true"
    >
      <path d="M12 3s6 5 6 11a6 6 0 0 1-12 0c0-2 1-3 1-5 1.5 1.5 3 2 3 2s-1-3 2-8z" />
    </svg>
  )
}
