'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const PREFIX = 'draft:'
const DEFAULT_DEBOUNCE_MS = 500

interface UseFormDraftOptions {
  /** Délai après la dernière modification avant l'écriture localStorage. */
  debounceMs?: number
  /** Désactive la persistance (ex: utilisateur a opt-out). */
  disabled?: boolean
}

interface UseFormDraftReturn<T> {
  draft: T
  update: (partial: Partial<T>) => void
  replace: (next: T) => void
  clear: () => void
  /** True après hydratation initiale (lecture localStorage terminée). */
  hydrated: boolean
}

function safeRead(key: string): unknown {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function safeWrite(key: string, value: unknown): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* quota / mode privé Safari : on accepte la perte silencieuse */
  }
}

function safeRemove(key: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(key)
  } catch {
    /* idem */
  }
}

/**
 * Persiste un draft de formulaire en localStorage, debouncé.
 *
 * Pattern d'usage :
 * ```
 * const { draft, update, clear, hydrated } = useFormDraft('publier-annonce', {
 *   titre: '', description: '', categorie: 'autre',
 * })
 * // <input value={draft.titre} onChange={(e) => update({ titre: e.target.value })} />
 * // Après submit réussi : clear()
 * ```
 *
 * Le hook démarre TOUJOURS avec `defaults` (SSR-safe, pas de mismatch),
 * puis hydrate depuis localStorage au mount. Le drapeau `hydrated` permet
 * d'éviter d'afficher prématurément un message « brouillon restauré » avant
 * la lecture du storage.
 */
export function useFormDraft<T extends object>(
  key: string,
  defaults: T,
  options: UseFormDraftOptions = {},
): UseFormDraftReturn<T> {
  const { debounceMs = DEFAULT_DEBOUNCE_MS, disabled = false } = options
  const storageKey = `${PREFIX}${key}`

  const [draft, setDraft] = useState<T>(defaults)
  const [hydrated, setHydrated] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestRef = useRef<T>(defaults)

  // Hydrate au mount (côté client uniquement)
  useEffect(() => {
    if (disabled) {
      setHydrated(true)
      return
    }
    const stored = safeRead(storageKey)
    if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
      const merged = { ...defaults, ...(stored as Partial<T>) }
      latestRef.current = merged
      setDraft(merged)
    }
    setHydrated(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, disabled])

  const schedulePersist = useCallback(
    (next: T) => {
      if (disabled) return
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        safeWrite(storageKey, next)
      }, debounceMs)
    },
    [storageKey, debounceMs, disabled],
  )

  const update = useCallback(
    (partial: Partial<T>) => {
      setDraft((cur) => {
        const next = { ...cur, ...partial }
        latestRef.current = next
        schedulePersist(next)
        return next
      })
    },
    [schedulePersist],
  )

  const replace = useCallback(
    (next: T) => {
      latestRef.current = next
      setDraft(next)
      schedulePersist(next)
    },
    [schedulePersist],
  )

  const clear = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    latestRef.current = defaults
    setDraft(defaults)
    safeRemove(storageKey)
  }, [defaults, storageKey])

  // Flush au démontage (perte de la page) — meilleur effort.
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        if (!disabled) safeWrite(storageKey, latestRef.current)
      }
    }
  }, [storageKey, disabled])

  return { draft, update, replace, clear, hydrated }
}
