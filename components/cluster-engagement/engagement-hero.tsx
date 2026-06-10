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
  // Teal — the brand spine. For dons, demarches, equipe, vie-paroisse.
  teal: {
    bg: 'var(--c-secondary)',
    ink: 'var(--c-neutral-50)',
    gradient: `
      radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--c-or) 45%, transparent) 0%, transparent 55%),
      radial-gradient(circle at 0% 110%, color-mix(in srgb, var(--c-sage) 35%, transparent) 0%, transparent 50%)
    `,
  },
  // Rouge — for veille-obseques (urgent/grief). Tinted with primary-darken so
  // the urgency reads but the warmth (or accent) holds the page together.
  rouge: {
    bg: 'var(--c-urgent)',
    ink: 'var(--c-neutral-50)',
    gradient: `
      radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--c-or) 30%, transparent) 0%, transparent 55%),
      radial-gradient(circle at 0% 110%, rgba(0,0,0,0.18) 0%, transparent 50%)
    `,
  },
  // Or — rare. Reserved for moments of liturgical celebration (fêtes).
  or: {
    bg: 'var(--c-or)',
    ink: 'var(--c-text)',
    gradient: `
      radial-gradient(circle at 100% 0%, color-mix(in srgb, white 35%, transparent) 0%, transparent 50%)
    `,
  },
}

/**
 * EngagementHero — surface deep-color en ouverture des pages du cluster
 * engagement (dons, démarches, équipe, vie de paroisse, veille obsèques).
 * Mock direction-2 réf. lignes 100-145 : eyebrow + Fraunces XL + body.
 * Le mock garantit cette signature visuelle constante — l'utilisateur sait
 * qu'il est dans une page "action" dès l'ouverture.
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
            fontVariationSettings: '"opsz" 144',
            fontWeight: 500,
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
