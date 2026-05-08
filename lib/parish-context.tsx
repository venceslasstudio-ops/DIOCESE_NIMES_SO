'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

import type { Paroisse } from '../payload-types'
import { trackEvent } from './analytics/plausible'

export const ALL_PAROISSES = 'toutes' as const
export const PARISH_STORAGE_KEY = 'selected_paroisse'

export type ParishSlug = string

interface ParishContextValue {
  selectedParish: ParishSlug
  setSelectedParish: (slug: ParishSlug) => void
  paroisses: Paroisse[]
  validSlugs: readonly ParishSlug[]
}

// Force usage React import (classic JSX runtime utilisé par Vitest/esbuild)
void React

const ParishContext = createContext<ParishContextValue | null>(null)

function isValidSlug(
  value: string | null | undefined,
  validSlugs: readonly string[],
): value is string {
  return typeof value === 'string' && validSlugs.includes(value)
}

export function ParishProvider({
  children,
  paroisses,
  defaultParish,
}: {
  children: ReactNode
  paroisses: Paroisse[]
  defaultParish: ParishSlug | null
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const validSlugs = useMemo<readonly ParishSlug[]>(
    () => [ALL_PAROISSES, ...paroisses.map((p) => p.slug)],
    [paroisses],
  )

  const initialParish = useMemo<ParishSlug>(() => {
    if (defaultParish && validSlugs.includes(defaultParish)) return defaultParish
    return ALL_PAROISSES
  }, [defaultParish, validSlugs])

  const [selectedParish, setSelectedParishState] = useState<ParishSlug>(initialParish)
  const mountedRef = useRef(false)

  useEffect(() => {
    if (mountedRef.current) return
    mountedRef.current = true

    let resolved: ParishSlug | null = null
    const fromUrl = searchParams.get('paroisse')
    if (isValidSlug(fromUrl, validSlugs)) {
      resolved = fromUrl
    } else {
      try {
        const stored = localStorage.getItem(PARISH_STORAGE_KEY)
        if (isValidSlug(stored, validSlugs)) {
          resolved = stored
        }
      } catch {
        /* localStorage indisponible (mode privé Safari) — fallback initialParish */
      }
    }

    if (resolved && resolved !== selectedParish) {
      setSelectedParishState(resolved)
    }

    trackEvent('Parish Selector Mounted', { defaultParish: initialParish })
    // Volontairement vide : exécution unique au mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const setSelectedParish = useCallback(
    (slug: ParishSlug) => {
      if (!validSlugs.includes(slug)) return
      setSelectedParishState(slug)
      try {
        localStorage.setItem(PARISH_STORAGE_KEY, slug)
      } catch {
        /* no-op */
      }
      const params = new URLSearchParams(searchParams.toString())
      params.set('paroisse', slug)
      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
      trackEvent('Parish Selected', { slug })
    },
    [pathname, router, searchParams, validSlugs],
  )

  const value = useMemo<ParishContextValue>(
    () => ({ selectedParish, setSelectedParish, paroisses, validSlugs }),
    [selectedParish, setSelectedParish, paroisses, validSlugs],
  )

  return <ParishContext.Provider value={value}>{children}</ParishContext.Provider>
}

export function useParish(): ParishContextValue {
  const ctx = useContext(ParishContext)
  if (!ctx) {
    throw new Error('useParish doit être utilisé à l’intérieur d’un <ParishProvider>')
  }
  return ctx
}
