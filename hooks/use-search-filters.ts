'use client'

import { useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

export interface SearchFiltersState {
  q?: string
  paroisse?: string
  type?: string
  period?: string
  sort?: string
}

type FilterKey = keyof SearchFiltersState

interface UseSearchFiltersReturn {
  filters: SearchFiltersState
  setFilter: (key: FilterKey, value: string | undefined) => void
  setFilters: (next: Partial<SearchFiltersState>) => void
  resetFilters: () => void
}

export function useSearchFilters(): UseSearchFiltersReturn {
  const searchParams = useSearchParams()
  const router = useRouter()

  const filters: SearchFiltersState = {
    q: searchParams.get('q') ?? undefined,
    paroisse: searchParams.get('paroisse') ?? undefined,
    type: searchParams.get('type') ?? undefined,
    period: searchParams.get('period') ?? undefined,
    sort: searchParams.get('sort') ?? undefined,
  }

  const buildUrl = useCallback((next: SearchFiltersState) => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(next)) {
      if (typeof value === 'string' && value !== '') {
        params.set(key, value)
      }
    }
    return `/recherche?${params.toString()}`
  }, [])

  const setFilter = useCallback(
    (key: FilterKey, value: string | undefined) => {
      const next = { ...filters, [key]: value }
      router.replace(buildUrl(next), { scroll: false })
    },
    [filters, buildUrl, router],
  )

  const setFilters = useCallback(
    (patch: Partial<SearchFiltersState>) => {
      const next = { ...filters, ...patch }
      router.replace(buildUrl(next), { scroll: false })
    },
    [filters, buildUrl, router],
  )

  const resetFilters = useCallback(() => {
    const next: SearchFiltersState = { q: filters.q }
    router.replace(buildUrl(next), { scroll: false })
  }, [filters.q, buildUrl, router])

  return { filters, setFilter, setFilters, resetFilters }
}
