'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useCallback } from 'react'
import type { CategorieValue } from '../../lib/feed/params'
import { trackEvent } from '../../lib/analytics/plausible'

const CATEGORIES: { value: CategorieValue | 'tout'; label: string }[] = [
  { value: 'tout', label: 'Tout' },
  { value: 'annonce', label: 'Annonces' },
  { value: 'evenement', label: 'Événements' },
  { value: 'besoin', label: 'Besoins' },
  { value: 'offre', label: 'Offres' },
  { value: 'urgence', label: 'Urgences' },
]

export function CategoryFilter() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const current = searchParams.get('categorie') ?? 'tout'

  const handleSelect = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value === 'tout') {
        params.delete('categorie')
      } else {
        params.set('categorie', value)
      }
      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })

      trackEvent('Feed View', {
        paroisse: searchParams.get('paroisse') ?? 'toutes',
        categorie: value,
        cursor: 'initial',
      })
    },
    [pathname, router, searchParams],
  )

  return (
    <nav
      aria-label="Filtrer par catégorie"
      className="mt-4 mb-6 flex gap-2 overflow-x-auto pb-1"
    >
      {CATEGORIES.map(({ value, label }) => {
        const isActive = current === value
        return (
          <button
            key={value}
            onClick={() => { handleSelect(value) }}
            aria-pressed={isActive}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isActive
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-card-foreground hover:bg-muted'
            }`}
          >
            {label}
          </button>
        )
      })}
    </nav>
  )
}
