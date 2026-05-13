'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { SearchHit } from '@/lib/search/provider'
import type { SearchFiltersState } from '@/hooks/use-search-filters'
import { useSearchFilters } from '@/hooks/use-search-filters'
import { SearchFilters } from '@/components/search/search-filters'
import { SearchResultCard } from '@/components/search/search-result-card'

interface ApiResponse {
  hits: SearchHit[]
  totalHits: number
  processingTimeMs: number
  query: string
  degraded?: boolean
  error?: string
}

const PERIOD_TO_SINCE: Record<string, number> = {
  '7d': Math.floor(Date.now() / 1000) - 7 * 86400,
  '30d': Math.floor(Date.now() / 1000) - 30 * 86400,
  '6m': Math.floor(Date.now() / 1000) - 180 * 86400,
}

const PAGE_SIZE = 20

function buildSearchUrl(filters: SearchFiltersState, offset: number): string {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.paroisse) params.set('paroisse', filters.paroisse)
  if (filters.type) params.set('indexes', filters.type)
  const since = filters.period ? PERIOD_TO_SINCE[filters.period] : undefined
  if (since) params.set('since', String(since))
  params.set('limit', String(PAGE_SIZE))
  params.set('offset', String(offset))
  return `/api/search?${params.toString()}`
}

export function SearchResultsClient() {
  const { filters, setFilters } = useSearchFilters()
  const [hits, setHits] = useState<SearchHit[]>([])
  const [totalHits, setTotalHits] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [degraded, setDegraded] = useState(false)
  const [offset, setOffset] = useState(0)
  const abortRef = useRef<AbortController | null>(null)

  const fetchResults = useCallback(
    async (currentFilters: SearchFiltersState, currentOffset: number, append: boolean) => {
      if (!currentFilters.q || currentFilters.q.length < 1) {
        setHits([])
        setTotalHits(0)
        return
      }

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setLoading(true)
      setError(null)

      try {
        const res = await fetch(buildSearchUrl(currentFilters, currentOffset), {
          signal: controller.signal,
        })

        if (!res.ok) {
          const json: unknown = await res.json()
          const data = json as ApiResponse
          throw new Error(data.error ?? 'Erreur inconnue')
        }

        const json: unknown = await res.json()
        const data = json as ApiResponse
        setDegraded(data.degraded ?? false)
        setTotalHits(data.totalHits)
        setHits((prev) => (append ? [...prev, ...data.hits] : data.hits))
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
        setError('La recherche est temporairement indisponible. Réessayez dans quelques instants.')
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    setOffset(0)
    setHits([])
    void fetchResults(filters, 0, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.q, filters.paroisse, filters.type, filters.period, filters.sort])

  const handleLoadMore = useCallback(() => {
    const nextOffset = offset + PAGE_SIZE
    setOffset(nextOffset)
    void fetchResults(filters, nextOffset, true)
  }, [filters, offset, fetchResults])

  const handleFiltersChange = useCallback(
    (next: SearchFiltersState) => {
      setFilters({ ...next, q: filters.q })
    },
    [filters.q, setFilters],
  )

  const hasMore = hits.length < totalHits

  return (
    <div className="flex gap-8">
      <div className="hidden w-56 flex-shrink-0 md:block">
        <SearchFilters
          paroisse={filters.paroisse}
          type={filters.type}
          period={filters.period}
          sort={filters.sort}
          onChange={handleFiltersChange}
        />
      </div>

      <section aria-label="Résultats de recherche" className="min-w-0 flex-1">
        {degraded ? (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
            Recherche en mode dégradé — les résultats peuvent être moins précis.
          </div>
        ) : null}

        <div className="mb-4 md:hidden">
          <SearchFilters
            paroisse={filters.paroisse}
            type={filters.type}
            period={filters.period}
            sort={filters.sort}
            onChange={handleFiltersChange}
          />
        </div>

        {error ? (
          <p role="alert" className="text-destructive py-8 text-center text-sm">
            {error}
          </p>
        ) : !loading && hits.length === 0 && filters.q ? (
          <p className="text-muted-foreground py-8 text-center text-sm">
            Aucun résultat pour «&nbsp;{filters.q}&nbsp;». Essayez sans accent ou avec un mot plus
            court.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {hits.map((hit) => (
              <SearchResultCard key={`${hit.indexName}-${hit.id}`} hit={hit} />
            ))}
          </div>
        )}

        {loading ? (
          <div aria-busy="true" className="flex justify-center py-8">
            <span className="sr-only">Chargement...</span>
            <div className="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
          </div>
        ) : null}

        {!loading && hasMore ? (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={handleLoadMore}
              className="border-border hover:bg-muted/60 rounded-full border px-6 py-2 text-sm transition-colors"
            >
              Charger plus de résultats
            </button>
          </div>
        ) : null}
      </section>
    </div>
  )
}
