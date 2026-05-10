'use client'

import { useState, useTransition } from 'react'
import { loadMorePetitesAnnonces } from '../../../app/actions/load-more-petites-annonces'
import { PetiteAnnonceCard } from './petite-annonce-card'
import { PetiteAnnonceCardSkeleton } from './petite-annonce-card-skeleton'
import type { PetiteAnnonceFeedParams } from '../../../lib/feed/petites-annonces-params'
import type { PetitesAnnonce } from '../../../payload-types'

interface Props {
  cursor: string
  paroisse?: PetiteAnnonceFeedParams['paroisse']
  categorie?: PetiteAnnonceFeedParams['categorie']
}

export function LoadMorePetitesAnnoncesButton({ cursor: initialCursor, paroisse, categorie }: Props) {
  const [docs, setDocs] = useState<PetitesAnnonce[]>([])
  const [currentCursor, setCurrentCursor] = useState<string | null>(initialCursor)
  const [hasMore, setHasMore] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleLoadMore = () => {
    if (!currentCursor || isPending) return
    setError(null)

    startTransition(async () => {
      const result = await loadMorePetitesAnnonces({ cursor: currentCursor, paroisse, categorie })

      if (!result.ok) {
        setError(result.error)
        return
      }

      setDocs((prev) => [...prev, ...result.docs])
      setCurrentCursor(result.nextCursor)
      setHasMore(result.hasMore)
    })
  }

  return (
    <div className="mt-6 space-y-4">
      {docs.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {docs.map((annonce) => (
            <PetiteAnnonceCard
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
          <PetiteAnnonceCardSkeleton />
          <PetiteAnnonceCardSkeleton />
          <PetiteAnnonceCardSkeleton />
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {hasMore && currentCursor && !isPending ? (
        <div className="flex justify-center">
          <button
            onClick={handleLoadMore}
            className="rounded-lg border border-border bg-card px-6 py-2.5 text-sm font-medium text-card-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Charger plus de petites annonces"
          >
            Charger plus
          </button>
        </div>
      ) : null}
    </div>
  )
}
