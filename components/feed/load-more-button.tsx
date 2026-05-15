'use client'

import { useState, useTransition } from 'react'
import { loadMoreAnnonces } from '../../app/actions/load-more-annonces'
import { AnnonceCard } from './annonce-card'
import { AnnonceCardSkeleton } from './annonce-card-skeleton'
import type { Annonce } from '../../payload-types'
import type { CategorieValue, ParoisseSlug } from '../../lib/feed/params'
import { trackEvent } from '../../lib/analytics/plausible'

interface Props {
  cursor: string
  paroisse?: ParoisseSlug
  categorie?: CategorieValue
}

export function LoadMoreButton({ cursor: initialCursor, paroisse, categorie }: Props) {
  const [docs, setDocs] = useState<Annonce[]>([])
  const [currentCursor, setCurrentCursor] = useState<string | null>(initialCursor)
  const [hasMore, setHasMore] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadCount, setLoadCount] = useState(0)
  const [isPending, startTransition] = useTransition()

  const handleLoadMore = () => {
    if (!currentCursor || isPending) return
    setError(null)

    trackEvent('Load More Clicked', {
      currentPage: loadCount + 2,
      paroisse: paroisse ?? 'toutes',
    })

    startTransition(async () => {
      const result = await loadMoreAnnonces({ cursor: currentCursor, paroisse, categorie })

      if (!result.ok) {
        setError(result.error)
        return
      }

      setDocs((prev) => [...prev, ...result.docs])
      setCurrentCursor(result.nextCursor)
      setHasMore(result.hasMore)
      setLoadCount((n) => n + 1)
    })
  }

  return (
    <div className="mt-6 space-y-4">
      {docs.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {docs.map((annonce) => (
            <AnnonceCard
              key={annonce.id}
              annonce={annonce}
              showParoisse={!paroisse || paroisse === 'toutes'}
            />
          ))}
        </div>
      ) : null}

      {isPending ? (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
          aria-label="Chargement en cours"
        >
          <AnnonceCardSkeleton />
          <AnnonceCardSkeleton />
          <AnnonceCardSkeleton />
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-destructive text-center text-sm">
          {error}
        </p>
      ) : null}

      {hasMore && currentCursor && !isPending ? (
        <div className="flex justify-center">
          <button
            onClick={handleLoadMore}
            className="border-border bg-card text-card-foreground hover:bg-muted focus-visible:ring-ring rounded-lg border px-6 py-2.5 text-sm font-medium shadow-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
            aria-label="Charger plus d'annonces"
          >
            Charger plus
          </button>
        </div>
      ) : null}
    </div>
  )
}
