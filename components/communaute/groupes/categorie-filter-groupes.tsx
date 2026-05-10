'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useCallback } from 'react'
import { VALID_CATEGORIES_GROUPES } from '../../../lib/groupes/categories'
import { trackEvent } from '../../../lib/analytics/plausible'

const CATEGORIES: { value: string; label: string }[] = [
  { value: 'tout', label: 'Tout' },
  ...VALID_CATEGORIES_GROUPES.map((c) => ({
    value: c,
    label:
      c === 'chorale'
        ? 'Chorale'
        : c === 'catechese'
          ? 'Catéchèse'
          : c === 'scouts'
            ? 'Scouts'
            : c === 'eap'
              ? 'EAP'
              : c === 'equipes-notre-dame'
                ? 'Équipes Notre-Dame'
                : c === 'saint-vincent'
                  ? 'Saint-Vincent-de-Paul'
                  : c === 'jeunes'
                    ? 'Jeunes'
                    : c === 'seniors'
                      ? 'Seniors'
                      : c === 'service'
                        ? 'Service'
                        : c === 'liturgie'
                          ? 'Liturgie'
                          : 'Autre',
  })),
]

export function CategorieFilterGroupes() {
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

      trackEvent('Groupes Annuaire View', {
        paroisse: searchParams.get('paroisse') ?? 'toutes',
        categorie: value,
        count: 'initial',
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
