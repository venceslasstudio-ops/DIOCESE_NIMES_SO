'use client'

import { useRouter, useSearchParams } from 'next/navigation'

const CATEGORIES = [
  { value: '', label: 'Tout' },
  { value: 'don', label: 'Don' },
  { value: 'vente', label: 'Vente' },
  { value: 'service', label: 'Service' },
  { value: 'covoiturage', label: 'Covoiturage' },
  { value: 'recherche', label: 'Recherche' },
  { value: 'colocation-temporaire', label: 'Coloc.' },
  { value: 'aide-bricolage', label: 'Bricolage' },
  { value: 'autre', label: 'Autre' },
]

export function CategorieFilter() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const current = searchParams.get('categorie') ?? ''

  const handleClick = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) {
      params.set('categorie', value)
    } else {
      params.delete('categorie')
    }
    router.push(`/communaute/annonces?${params.toString()}`)
  }

  return (
    <div
      style={{
        display: 'flex',
        gap: 6,
        padding: '10px 16px 0',
        overflowX: 'auto',
        scrollbarWidth: 'none',
        WebkitOverflowScrolling: 'touch',
      }}
      role="group"
      aria-label="Filtrer par catégorie"
    >
      {CATEGORIES.map((cat) => {
        const active = current === cat.value
        return (
          <button
            key={cat.value}
            onClick={() => {
              handleClick(cat.value)
            }}
            aria-pressed={active}
            style={{
              flexShrink: 0,
              padding: '5px 12px',
              borderRadius: 'var(--r-pill)',
              border: active ? '1px solid var(--c-secondary)' : '1px solid var(--c-border)',
              background: active ? 'var(--c-secondary)' : 'var(--c-surface)',
              color: active ? 'var(--c-neutral-50)' : 'var(--c-text)',
              fontSize: 12.5,
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'background 0.15s, color 0.15s',
              whiteSpace: 'nowrap',
            }}
          >
            {cat.label}
          </button>
        )
      })}
    </div>
  )
}
