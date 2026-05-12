'use client'

import React, { createContext, useCallback, useContext, useRef, useState } from 'react'

import type { AppearancePrefs } from '@/lib/appearance/schema'
import { APPEARANCE_DEFAULTS } from '@/lib/appearance/schema'
import { applyAppearanceToDOM } from '@/lib/appearance/apply'

interface AppearanceContextValue {
  prefs: AppearancePrefs
  updatePrefs: (partial: Partial<AppearancePrefs>) => void
  isUpdating: boolean
}

const AppearanceContext = createContext<AppearanceContextValue>({
  prefs: APPEARANCE_DEFAULTS,
  updatePrefs: () => undefined,
  isUpdating: false,
})

export function useAppearance(): AppearanceContextValue {
  return useContext(AppearanceContext)
}

interface AppearanceProviderProps {
  children: React.ReactNode
  initialPrefs?: AppearancePrefs
}

/**
 * Provider client pour les préférences d'apparence.
 * - Synchronise les changements vers l'API (PATCH) sans reload.
 * - Met à jour les dataset HTML immédiatement (pas de re-render Navbar).
 * - Pour les visiteurs non-connectés : garde en mémoire sans persister.
 */
export function AppearanceProvider({ children, initialPrefs }: AppearanceProviderProps) {
  const [prefs, setPrefs] = useState<AppearancePrefs>(initialPrefs ?? APPEARANCE_DEFAULTS)
  const [isUpdating, setIsUpdating] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const updatePrefs = useCallback(
    (partial: Partial<AppearancePrefs>) => {
      const next = { ...prefs, ...partial }
      setPrefs(next)
      applyAppearanceToDOM(partial)

      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        setIsUpdating(true)
        fetch('/api/preferences/appearance', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(partial),
          credentials: 'same-origin',
        })
          .catch(() => {
            // Dégradation silencieuse — la pref est déjà appliquée en local
          })
          .finally(() => {
            setIsUpdating(false)
          })
      }, 600)
    },
    [prefs],
  )

  return (
    <AppearanceContext.Provider value={{ prefs, updatePrefs, isUpdating }}>
      {children}
    </AppearanceContext.Provider>
  )
}
