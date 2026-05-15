'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useCallback } from 'react'
import type { CategorieValue } from '../../lib/feed/params'
import { trackEvent } from '../../lib/analytics/plausible'

// Chips du canvas : "Récentes" (tri par date desc), "Toutes" (toutes catégories),
// "Cette semaine" (filter dernière semaine). On conserve aussi les catégories fines
// via le paramètre "categorie" pour la compatibilité.

type ChipValue = 'recentes' | 'toutes' | 'semaine'

const CHIPS: { value: ChipValue; label: string }[] = [
  { value: 'recentes', label: 'Récentes' },
  { value: 'toutes', label: 'Toutes' },
  { value: 'semaine', label: 'Cette semaine' },
]

function getActiveChip(params: ReturnType<typeof useSearchParams>): ChipValue {
  const semaine = params.get('semaine')
  const tri = params.get('tri')
  if (semaine === '1') return 'semaine'
  if (tri === 'toutes') return 'toutes'
  return 'recentes'
}

export function CategoryFilter() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const active = getActiveChip(searchParams)

  const handleSelect = useCallback(
    (value: ChipValue) => {
      const params = new URLSearchParams(searchParams.toString())
      // Réinitialise les params de filtre temps
      params.delete('semaine')
      params.delete('tri')
      params.delete('categorie')

      if (value === 'semaine') {
        params.set('semaine', '1')
      } else if (value === 'toutes') {
        params.set('tri', 'toutes')
      }
      // 'recentes' = défaut, pas de param spécial

      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })

      trackEvent('Feed View', {
        paroisse: searchParams.get('paroisse') ?? 'toutes',
        categorie: value as string as CategorieValue,
        cursor: 'initial',
      })
    },
    [pathname, router, searchParams],
  )

  return (
    <nav
      id="annonces-filter-chips"
      aria-label="Filtrer les annonces"
      style={{
        display: 'flex',
        gap: 6,
        padding: '10px 16px 6px',
        overflowX: 'auto',
        scrollbarWidth: 'none',
      }}
    >
      {CHIPS.map(({ value, label }) => {
        const isActive = active === value
        return (
          <button
            key={value}
            type="button"
            onClick={() => {
              handleSelect(value)
            }}
            aria-pressed={isActive}
            style={{
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '5px 14px',
              borderRadius: 9999,
              border: isActive ? `1px solid var(--c-secondary)` : '1px solid var(--c-border)',
              background: isActive ? 'var(--c-secondary)' : 'var(--c-surface)',
              color: isActive ? '#fff' : 'var(--c-text-secondary)',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'background 0.15s, color 0.15s',
            }}
          >
            {label}
          </button>
        )
      })}
    </nav>
  )
}
