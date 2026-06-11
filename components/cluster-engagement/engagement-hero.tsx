import Image from 'next/image'
import type { ReactNode } from 'react'

import { ILLUSTRATIONS, type IllustrationKey } from '@/lib/images/catalog'

export type EngagementHeroVariant = 'teal' | 'rouge' | 'or'

interface EngagementHeroProps {
  variant?: EngagementHeroVariant
  eyebrow?: string
  title: ReactNode
  subtitle?: ReactNode
  trailing?: ReactNode
  /** Illustration du catalogue fondue dans le fond (masque dégradé, ~30%) */
  illustration?: IllustrationKey
}

const VARIANT: Record<EngagementHeroVariant, { bg: string; ink: string; gradient: string }> = {
  // Encre — la "Surface: #0F172A" du design. Pour dons, démarches, équipe,
  // vie-paroisse : signature constante des pages action.
  teal: {
    bg: 'var(--c-primary)',
    ink: '#ffffff',
    gradient: `
      radial-gradient(circle at 100% 0%, rgba(253, 103, 3, 0.28) 0%, transparent 55%),
      radial-gradient(circle at 0% 110%, rgba(234, 226, 248, 0.22) 0%, transparent 50%)
    `,
  },
  // Rouge — veille-obsèques (urgence/deuil) : encre teintée de rouge, l'urgence
  // se lit dans le glow sans sacrifier le contraste AAA du texte blanc.
  rouge: {
    bg: 'var(--c-primary)',
    ink: '#ffffff',
    gradient: `
      radial-gradient(circle at 100% 0%, rgba(185, 28, 28, 0.45) 0%, transparent 60%),
      radial-gradient(circle at 0% 110%, rgba(253, 103, 3, 0.14) 0%, transparent 50%)
    `,
  },
  // Or — rare. Fêtes liturgiques : pastel ambre, texte encre.
  or: {
    bg: 'var(--c-or-soft)',
    ink: 'var(--c-text)',
    gradient: `
      radial-gradient(circle at 100% 0%, rgba(255, 255, 255, 0.5) 0%, transparent 50%)
    `,
  },
}

/**
 * EngagementHero — surface encre (#0F172A, la Surface du design 2026-06) en
 * ouverture des pages du cluster engagement (dons, démarches, équipe, vie de
 * paroisse, veille obsèques). Eyebrow + display Inter + body, glows orange
 * brand et lilas. Signature constante : l'utilisateur sait qu'il est dans une
 * page "action" dès l'ouverture.
 */
export function EngagementHero({
  variant = 'teal',
  eyebrow,
  title,
  subtitle,
  trailing,
  illustration,
}: EngagementHeroProps) {
  const v = VARIANT[variant]
  const img = illustration ? ILLUSTRATIONS[illustration] : null
  return (
    <header
      style={{
        margin: '14px 16px 0',
        padding: '24px 22px 22px',
        borderRadius: 'var(--r-6)',
        background: v.bg,
        color: v.ink,
        boxShadow: 'var(--sh-hero)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {img ? (
        <Image
          src={img.src}
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 720px"
          style={{
            objectFit: 'cover',
            opacity: 0.3,
            maskImage: 'linear-gradient(to left, black 25%, transparent 80%)',
            WebkitMaskImage: 'linear-gradient(to left, black 25%, transparent 80%)',
          }}
          aria-hidden="true"
        />
      ) : null}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: v.gradient,
        }}
      />
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {eyebrow ? (
          <span
            style={{
              fontFamily: 'var(--ff-ui)',
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: `color-mix(in srgb, ${v.ink} 78%, transparent)`,
            }}
          >
            {eyebrow}
          </span>
        ) : null}
        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontWeight: 600,
            fontSize: 'clamp(28px, 8vw, 38px)',
            lineHeight: 1.0,
            letterSpacing: '-0.025em',
            color: v.ink,
            margin: 0,
            textWrap: 'balance',
          }}
        >
          {title}
        </h1>
        {subtitle ? (
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.55,
              color: `color-mix(in srgb, ${v.ink} 88%, transparent)`,
              margin: 0,
              maxWidth: '38ch',
            }}
          >
            {subtitle}
          </p>
        ) : null}
        {trailing}
      </div>
    </header>
  )
}
