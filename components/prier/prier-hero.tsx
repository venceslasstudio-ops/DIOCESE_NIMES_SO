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

/**
 * Pill colors — basés sur les tokens liturgiques du design system. Ratio AAA
 * vérifié sur fond clair. Auparavant hardcodés en hex ; le swap vers tokens
 * permet le dark mode automatique et corrige la dérive vs `--c-*-soft` /
 * `--c-violet` / etc. déjà définis dans globals.css.
 */
const PILL_COLORS: Record<LiturgPillCouleur, { bg: string; fg: string; dot: string }> = {
  vert: { bg: 'var(--c-sage-soft)', fg: 'var(--c-secondary)', dot: 'var(--c-sage)' },
  blanc: { bg: 'var(--c-or-soft)', fg: 'var(--c-text)', dot: 'var(--c-or)' },
  rouge: { bg: 'var(--c-rouge-soft)', fg: 'var(--c-rouge)', dot: 'var(--c-rouge)' },
  violet: { bg: 'var(--c-violet-soft)', fg: 'var(--c-violet)', dot: 'var(--c-violet)' },
  rose: { bg: 'var(--c-rose-soft)', fg: 'var(--c-rouge)', dot: 'var(--c-rose)' },
  or: { bg: 'var(--c-or-soft)', fg: 'var(--c-or)', dot: 'var(--c-or)' },
}

/** Mapping label couleur liturgique français (au lieu de "Couleur liturgique" générique). */
const COULEUR_LABEL: Record<LiturgPillCouleur, string> = {
  vert: 'Vert',
  blanc: 'Blanc',
  rouge: 'Rouge',
  violet: 'Violet',
  rose: 'Rose',
  or: 'Or',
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
        padding: '24px 22px',
        borderRadius: 'var(--r-6)',
        background: `
          radial-gradient(circle at 100% 0%, color-mix(in srgb, ${pillColors.dot} 18%, transparent) 0%, transparent 55%),
          radial-gradient(circle at 0% 100%, color-mix(in srgb, var(--c-or) 10%, transparent) 0%, transparent 50%),
          var(--c-bg-warm)
        `,
        border: '1px solid var(--c-border)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Micro date */}
      <p
        className="text-label"
        style={{
          fontSize: 11,
          fontWeight: 500,
          letterSpacing: '0.06em',
          textTransform: 'none',
          color: 'var(--c-text-secondary)',
          margin: 0,
        }}
      >
        {displayDate}
      </p>

      {/* Season display (h2 — page h1 is sr-only "Prier" in page.tsx) */}
      <h2
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 'clamp(28px, 7vw, 36px)',
          fontWeight: 500,
          lineHeight: 1.0,
          letterSpacing: '-0.025em',
          color: 'var(--c-text)',
          margin: '6px 0 0',
          textWrap: 'balance',
        }}
      >
        {season.name}
      </h2>

      {/* Pills row — liturgical color dot inline with optional octave */}
      <div
        style={{
          marginTop: 14,
          display: 'flex',
          gap: 8,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            padding: '5px 12px',
            borderRadius: 'var(--r-pill)',
            background: pillColors.bg,
            color: pillColors.fg,
            fontSize: 11.5,
            fontWeight: 500,
            letterSpacing: '0.02em',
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
            aria-hidden="true"
          />
          {COULEUR_LABEL[couleur]}
        </span>

        {octave ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 'var(--r-pill)',
              fontSize: 11.5,
              fontWeight: 500,
              lineHeight: 1,
              background: 'var(--c-or-soft)',
              color: 'var(--c-or)',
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
