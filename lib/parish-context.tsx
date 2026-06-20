'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

import type { Paroisse } from '../payload-types'
import { trackEvent } from './analytics/plausible'
import { PARISH_COOKIE_KEY, PARISH_STORAGE_KEY } from './parish-cookie'

export const ALL_PAROISSES = 'toutes' as const
// Ré-export legacy : les modules clients peuvent continuer à importer depuis
// parish-context ; les RSC doivent importer lib/parish-cookie directement.
export { PARISH_COOKIE_KEY, PARISH_STORAGE_KEY }

export type ParishSlug = string

interface ParishContextValue {
  selectedParish: ParishSlug
  setSelectedParish: (slug: ParishSlug) => void
  paroisses: Paroisse[]
  validSlugs: readonly ParishSlug[]
  /**
   * true pendant le re-render serveur déclenché par un changement de
   * paroisse (router.replace). Permet aux cartes dépendantes de la paroisse
   * (ex. « Prochaine messe ») d'afficher un skeleton au lieu des données de
   * la paroisse précédente pendant 2-4 s.
   */
  isParishChanging: boolean
}

function writeParishCookie(slug: ParishSlug) {
  if (typeof document === 'undefined') return
  // 1 an, lax — non sensible
  document.cookie = `${PARISH_COOKIE_KEY}=${encodeURIComponent(slug)}; path=/; max-age=31536000; samesite=lax`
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
  cookieParish = null,
}: {
  children: ReactNode
  paroisses: Paroisse[]
  defaultParish: ParishSlug | null
  // Slug lu côté serveur depuis le cookie — évite l'hydration mismatch quand
  // l'utilisateur a déjà choisi une paroisse différente du défaut.
  cookieParish?: ParishSlug | null
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const validSlugs = useMemo<readonly ParishSlug[]>(
    () => [ALL_PAROISSES, ...paroisses.map((p) => p.slug)],
    [paroisses],
  )

  const initialParish = useMemo<ParishSlug>(() => {
    if (cookieParish && validSlugs.includes(cookieParish)) return cookieParish
    if (defaultParish && validSlugs.includes(defaultParish)) return defaultParish
    return ALL_PAROISSES
  }, [cookieParish, defaultParish, validSlugs])

  const [selectedParish, setSelectedParishState] = useState<ParishSlug>(initialParish)
  const [isParishChanging, startParishTransition] = useTransition()
  const mountedRef = useRef(false)

  useEffect(() => {
    if (mountedRef.current) return
    mountedRef.current = true

    // Priorité au deep-link URL ?paroisse=... (le cookie a déjà servi au SSR).
    // localStorage est consulté seulement si pas de cookie SSR — migration
    // pour utilisateurs existants qui n'ont que localStorage.
    let resolved: ParishSlug | null = null
    const fromUrl = searchParams.get('paroisse')
    if (isValidSlug(fromUrl, validSlugs)) {
      resolved = fromUrl
    } else if (!cookieParish) {
      try {
        const stored = localStorage.getItem(PARISH_STORAGE_KEY)
        if (isValidSlug(stored, validSlugs)) {
          resolved = stored
          // Migre localStorage → cookie pour les prochains SSR
          writeParishCookie(stored)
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
      writeParishCookie(slug)
      const params = new URLSearchParams(searchParams.toString())
      params.set('paroisse', slug)
      const qs = params.toString()
      // Transition : isParishChanging reste true jusqu'à ce que le serveur ait
      // renvoyé la page pour la nouvelle paroisse → skeletons côté consommateurs.
      startParishTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
      })
      trackEvent('Parish Selected', { slug })
    },
    [pathname, router, searchParams, validSlugs, startParishTransition],
  )

  const value = useMemo<ParishContextValue>(
    () => ({ selectedParish, setSelectedParish, paroisses, validSlugs, isParishChanging }),
    [selectedParish, setSelectedParish, paroisses, validSlugs, isParishChanging],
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
