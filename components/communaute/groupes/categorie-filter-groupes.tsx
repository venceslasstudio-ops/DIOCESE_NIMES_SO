'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useCallback } from 'react'
import { VALID_CATEGORIES_GROUPES } from '../../../lib/groupes/categories'
import { trackEvent } from '../../../lib/analytics/plausible'

const CAT_LABELS: Record<string, string> = {
  chorale: 'Chorale',
  catechese: 'Catéchèse',
  scouts: 'Scouts',
  eap: 'EAP',
  'equipes-notre-dame': 'Équipes Notre-Dame',
  'saint-vincent': 'Saint-Vincent-de-Paul',
  jeunes: 'Jeunes',
  seniors: 'Seniors',
  service: 'Service',
  liturgie: 'Liturgie',
  autre: 'Autre',
}

const CATEGORIES: { value: string; label: string }[] = [
  { value: 'tout', label: 'Tous' },
  ...VALID_CATEGORIES_GROUPES.map((c) => ({ value: c, label: CAT_LABELS[c] ?? c })),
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
      style={{
        display: 'flex',
        gap: 6,
        padding: '10px 16px 0',
        overflowX: 'auto',
        scrollbarWidth: 'none',
      }}
      className="scroll-fade-x [&::-webkit-scrollbar]:hidden"
    >
      {CATEGORIES.map(({ value, label }) => {
        const isActive = current === value
        return (
          <button
            key={value}
            onClick={() => {
              handleSelect(value)
            }}
            aria-pressed={isActive}
            style={
              isActive
                ? {
                    background: 'var(--c-secondary)',
                    color: 'var(--c-neutral-50)',
                    borderColor: 'var(--c-secondary)',
                    padding: '4px 12px',
                    borderRadius: 'var(--r-pill)',
                    border: '1px solid var(--c-secondary)',
                    fontSize: 13,
                    fontWeight: 500,
                    whiteSpace: 'nowrap' as const,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }
                : {
                    background: 'var(--c-surface)',
                    color: 'var(--c-text)',
                    borderColor: 'var(--c-border)',
                    padding: '4px 12px',
                    borderRadius: 'var(--r-pill)',
                    border: '1px solid var(--c-border)',
                    fontSize: 13,
                    fontWeight: 500,
                    whiteSpace: 'nowrap' as const,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }
            }
          >
            {label}
          </button>
        )
      })}
    </nav>
  )
}
