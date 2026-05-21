'use client'

import { useRouter, useSearchParams } from 'next/navigation'

const FACETS: Array<{ label: string; value: string }> = [
  { label: 'Tout', value: '' },
  { label: 'Annonces', value: 'annonces' },
  { label: 'Homélies', value: 'homelies' },
  { label: 'Événements', value: 'evenements' },
  { label: 'Groupes', value: 'groupes' },
]

/**
 * Clickable type facet chips for /recherche.
 * Reads/writes the `type` URL searchParam (mapped to Meilisearch indexes).
 */
export function RechercheFacets() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentType = searchParams.get('type') ?? ''

  const selectFacet = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('type', value)
    else params.delete('type')
    router.replace(`/recherche${params.toString() ? `?${params.toString()}` : ''}`, {
      scroll: false,
    })
  }

  return (
    <div
      role="tablist"
      aria-label="Filtrer par type"
      style={{
        display: 'flex',
        gap: 6,
        padding: '0 16px 12px',
        overflowX: 'auto',
        scrollbarWidth: 'none',
      }}
      className="[&::-webkit-scrollbar]:hidden"
    >
      {FACETS.map((f) => {
        const isActive = f.value === currentType
        return (
          <button
            key={f.value || 'all'}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => {
              selectFacet(f.value)
            }}
            className="pill"
            style={
              isActive
                ? {
                    background: 'var(--c-secondary)',
                    color: 'var(--c-neutral-50)',
                    borderColor: 'var(--c-secondary)',
                    flexShrink: 0,
                    cursor: 'pointer',
                  }
                : { flexShrink: 0, cursor: 'pointer' }
            }
          >
            {f.label}
          </button>
        )
      })}
    </div>
  )
}
