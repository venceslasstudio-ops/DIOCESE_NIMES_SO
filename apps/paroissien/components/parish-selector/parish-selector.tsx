import Link from 'next/link'

import type { Paroisse } from '../../lib/supabase/types'

interface ParishSelectorProps {
  paroisses: Paroisse[]
  activeSlug: string
}

/**
 * Sélecteur de paroisse minimaliste — pure server component pour la sous-app
 * paroissien. La sélection navigue via `?paroisse=<slug>` (filtre de la home).
 * Pour la version riche (cookie, multi-source, mode hero), voir le repo
 * principal `components/parish-selector/parish-selector.tsx`.
 */
export function ParishSelector({ paroisses, activeSlug }: ParishSelectorProps) {
  if (!paroisses.length) return null

  return (
    <nav className="parish-bar" aria-label="Sélection de la paroisse">
      {paroisses.map((p) => {
        const isActive = p.slug === activeSlug
        const color = p.couleur ?? 'var(--p-bethleem)'
        return (
          <Link
            key={p.slug}
            href={`/?paroisse=${p.slug}`}
            className={`parish-pill ${isActive ? 'active' : ''}`}
            data-active={isActive ? 'true' : undefined}
            aria-current={isActive ? 'page' : undefined}
          >
            <span className="dot" style={{ background: color }} aria-hidden="true" />
            {p.nomCourt ?? p.nom}
          </Link>
        )
      })}
    </nav>
  )
}
