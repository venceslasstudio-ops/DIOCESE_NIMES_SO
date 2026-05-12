'use client'

import { useState, useTransition, useEffect, useRef } from 'react'
import { AnnonceCard } from '../feed/annonce-card'
import { EventTeaserCard } from './event-teaser-card'
import { HomelyTeaserCard } from './homely-teaser-card'
import { HomeFeedSkeleton } from './home-feed-skeleton'
import { EmptyHomeFeed } from './empty-home-feed'
import { loadMoreHomeFeed } from '../../app/actions/load-more-home-feed'
import type { HomeFeedItem, FeedType } from '../../lib/home/types'
import { trackEvent } from '../../lib/analytics/plausible'

interface Props {
  initialItems: HomeFeedItem[]
  nextCursor: string | null
  hasMore: boolean
  paroisseSlug: string
  type: FeedType
}

export function HomeFeed({
  initialItems,
  nextCursor,
  hasMore: initialHasMore,
  paroisseSlug,
  type,
}: Props) {
  const [docs, setDocs] = useState<HomeFeedItem[]>(initialItems)
  const [cursor, setCursor] = useState<string | null>(nextCursor)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const loaderRef = useRef<HTMLButtonElement | null>(null)

  const loadMore = () => {
    if (!cursor || isPending) return
    setError(null)

    startTransition(async () => {
      const result = await loadMoreHomeFeed({ cursor, paroisse: paroisseSlug, type })

      if (!result.ok) {
        setError(result.error)
        return
      }

      setDocs((prev) => [...prev, ...result.docs])
      setCursor(result.nextCursor)
      setHasMore(result.hasMore)
    })
  }

  useEffect(() => {
    const el = loaderRef.current
    if (!el || !hasMore || isPending) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore()
        }
      },
      { rootMargin: '200px' },
    )

    observer.observe(el)
    return () => {
      observer.disconnect()
    }
  }, [hasMore, isPending, cursor])

  useEffect(() => {
    // Reset when paroisse or type changes
    setDocs(initialItems)
    setCursor(nextCursor)
    setHasMore(initialHasMore)
    setError(null)
  }, [initialItems, nextCursor, initialHasMore, paroisseSlug, type])

  if (docs.length === 0 && !isPending) {
    return <EmptyHomeFeed paroisseSlug={paroisseSlug} />
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {docs.map((item, i) => {
          const key = `${item.kind}-${String(item.id)}`
          const handleClick = () => {
            trackEvent('Home Feed Item Clicked', {
              type: item.kind,
              position: i + 1,
            })
          }
          switch (item.kind) {
            case 'annonce':
              return (
                <div key={key} onClick={handleClick} role="presentation">
                  <AnnonceCard
                    annonce={item.data}
                    priority={i < 3}
                    showParoisse={paroisseSlug === 'toutes'}
                  />
                </div>
              )
            case 'evenement':
              return (
                <div key={key} onClick={handleClick} role="presentation">
                  <EventTeaserCard event={item.data} />
                </div>
              )
            case 'homelie':
              return (
                <div key={key} onClick={handleClick} role="presentation">
                  <HomelyTeaserCard homelie={item.data} />
                </div>
              )
          }
        })}
      </div>

      {isPending ? <HomeFeedSkeleton /> : null}

      {error ? (
        <p role="alert" className="text-destructive text-center text-sm">
          {error}
        </p>
      ) : null}

      {hasMore && cursor && !isPending ? (
        <div className="flex justify-center">
          <button
            ref={loaderRef}
            onClick={loadMore}
            className="border-border bg-card text-card-foreground hover:bg-muted focus-visible:ring-ring rounded-lg border px-6 py-2.5 text-sm font-medium shadow-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
            aria-label="Charger plus d'actualités"
          >
            Charger plus
          </button>
        </div>
      ) : null}
    </div>
  )
}
