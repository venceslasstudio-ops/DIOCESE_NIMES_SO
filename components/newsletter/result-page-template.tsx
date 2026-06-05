import type { ReactNode } from 'react'

export type ResultPageTone = 'primary' | 'sage' | 'neutral' | 'urgent'

interface ResultPageTemplateProps {
  tone?: ResultPageTone
  icon: ReactNode
  title: string
  body?: ReactNode
  children?: ReactNode
}

const TONE_BG: Record<ResultPageTone, string> = {
  primary: 'var(--c-primary-soft)',
  sage: 'var(--c-sage-soft)',
  neutral: 'var(--c-neutral-100)',
  urgent: 'var(--c-rouge-soft)',
}

const TONE_FG: Record<ResultPageTone, string> = {
  primary: 'var(--c-primary)',
  sage: 'oklch(0.40 0.10 150)',
  neutral: 'var(--c-text-secondary)',
  urgent: 'var(--c-urgent)',
}

/**
 * Result page template — partagé par toutes les confirmations newsletter
 * (succès, erreur, désabonnement). Réécrit en tokens Lumineux pour sortir
 * du bg-violet-600 / text-stone-* Tailwind hors marque. Suppression
 * complète des emojis (🎉 ✨ 👋 ⏳ ❌ 📭) au profit d'icônes SVG ou
 * glyphes éditoriaux serif.
 */
export function ResultPageTemplate({
  tone = 'primary',
  icon,
  title,
  body,
  children,
}: ResultPageTemplateProps) {
  return (
    <main
      style={{
        minHeight: 'calc(100svh - 72px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 24px',
        textAlign: 'center',
        gap: 18,
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: 88,
          height: 88,
          borderRadius: '50%',
          background: TONE_BG[tone],
          color: TONE_FG[tone],
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon}
      </div>
      <h1
        className="font-display"
        style={{
          fontSize: 'clamp(26px, 7vw, 32px)',
          fontWeight: 500,
          fontStyle: 'italic',
          lineHeight: 1.15,
          letterSpacing: '-0.02em',
          color: 'var(--c-text)',
          margin: 0,
          maxWidth: '20ch',
          textWrap: 'balance',
          fontVariationSettings: '"opsz" 144',
        }}
      >
        {title}
      </h1>
      {body ? (
        <p
          style={{
            color: 'var(--c-text-muted)',
            fontSize: 14,
            lineHeight: 1.55,
            maxWidth: '38ch',
            margin: 0,
          }}
        >
          {body}
        </p>
      ) : null}
      {children ? (
        <div
          style={{
            marginTop: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            alignItems: 'center',
          }}
        >
          {children}
        </div>
      ) : null}
    </main>
  )
}
