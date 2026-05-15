'use client'

import { useState, useTransition } from 'react'
import { loadMorePetitesAnnonces } from '../../../app/actions/load-more-petites-annonces'
import { PetiteAnnonceCard } from './petite-annonce-card'
import type { PetiteAnnonceFeedParams } from '../../../lib/feed/petites-annonces-params'
import type { PetitesAnnonce } from '../../../payload-types'

interface Props {
  cursor: string
  paroisse?: PetiteAnnonceFeedParams['paroisse']
  categorie?: PetiteAnnonceFeedParams['categorie']
}

export function LoadMorePetitesAnnoncesButton({
  cursor: initialCursor,
  paroisse,
  categorie,
}: Props) {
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
    <div style={{ marginTop: 4 }}>
      {docs.length > 0
        ? docs.map((annonce) => (
            <PetiteAnnonceCard
              key={annonce.id}
              annonce={annonce}
              showParoisse={!paroisse || paroisse === 'toutes'}
            />
          ))
        : null}

      {isPending ? (
        <div aria-busy="true" aria-label="Chargement en cours">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                background: 'var(--c-surface)',
                borderRadius: 'var(--r-3)',
                border: '1px solid var(--c-border)',
                padding: 12,
                marginBottom: 10,
                display: 'flex',
                gap: 12,
                height: 114,
              }}
              aria-hidden="true"
            >
              <div
                style={{
                  width: 90,
                  height: 90,
                  borderRadius: 'var(--r-2)',
                  background: 'var(--c-neutral-100)',
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1 }} />
            </div>
          ))}
        </div>
      ) : null}

      {error ? (
        <p role="alert" style={{ textAlign: 'center', fontSize: 13, color: 'var(--c-rouge)' }}>
          {error}
        </p>
      ) : null}

      {hasMore && currentCursor && !isPending ? (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 6 }}>
          <button
            onClick={handleLoadMore}
            aria-label="Charger plus de petites annonces"
            style={{
              padding: '10px 24px',
              borderRadius: 'var(--r-pill)',
              border: '1px solid var(--c-border)',
              background: 'var(--c-surface)',
              color: 'var(--c-text)',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
              boxShadow: 'var(--sh-1)',
            }}
          >
            Charger plus
          </button>
        </div>
      ) : null}
    </div>
  )
}
