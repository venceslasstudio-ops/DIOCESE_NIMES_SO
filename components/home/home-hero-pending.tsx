'use client'

import type { ReactNode } from 'react'

import { useParish } from '../../lib/parish-context'

/**
 * Garde de chargement autour de la carte « Prochaine messe » de l'accueil.
 *
 * Quand l'utilisateur change de paroisse, le contenu serveur de la carte
 * reste celui de la paroisse précédente pendant la durée du re-render RSC
 * (2-4 s en réseau lent). Pendant `isParishChanging`, on masque la carte
 * périmée et on affiche un skeleton aux mêmes dimensions — jamais de données
 * fausses, jamais de saut de layout.
 */
export function HomeHeroPending({ children }: { children: ReactNode }) {
  const { isParishChanging } = useParish()

  if (!isParishChanging) return <>{children}</>

  return (
    <section
      aria-label="Prochaine messe"
      role="status"
      aria-live="polite"
      style={{ padding: '4px 16px 0' }}
      data-testid="home-hero-skeleton"
    >
      <span className="sr-only">Chargement des horaires de la paroisse choisie</span>
      <div
        aria-hidden="true"
        style={{
          borderRadius: 20,
          overflow: 'hidden',
          padding: '22px 18px 18px',
          background: 'var(--c-surface, #ffffff)',
          border: '1px solid var(--c-border, #e7e7ec)',
          boxShadow: 'var(--sh-1)',
        }}
      >
        <div className="bg-muted/60 h-3 w-40 animate-pulse rounded-full motion-reduce:animate-none" />
        <div className="bg-muted/60 mt-3 h-10 w-3/4 animate-pulse rounded-xl motion-reduce:animate-none" />
        <div className="bg-muted/60 mt-3 h-4 w-1/2 animate-pulse rounded-full motion-reduce:animate-none" />
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <div className="bg-muted/60 h-10 w-32 animate-pulse rounded-full motion-reduce:animate-none" />
          <div className="bg-muted/60 h-10 w-32 animate-pulse rounded-full motion-reduce:animate-none" />
        </div>
      </div>
    </section>
  )
}
