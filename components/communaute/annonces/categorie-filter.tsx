'use client'

import { useRouter, useSearchParams } from 'next/navigation'

const CATEGORIES = [
  { value: '', label: 'Toutes' },
  { value: 'don', label: 'Don' },
  { value: 'vente', label: 'Vente' },
  { value: 'recherche', label: 'Recherche' },
  { value: 'service', label: 'Service' },
  { value: 'covoiturage', label: 'Covoiturage' },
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
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par catégorie">
      {CATEGORIES.map((cat) => {
        const active = current === cat.value
        return (
          <button
            key={cat.value}
            onClick={() => {
              handleClick(cat.value)
            }}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              active
                ? 'bg-primary text-primary-foreground'
                : 'border-border border bg-card text-card-foreground hover:bg-muted'
            }`}
            aria-pressed={active}
          >
            {cat.label}
          </button>
        )
      })}
    </div>
  )
}
