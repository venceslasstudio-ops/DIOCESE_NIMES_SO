import { useCallback, useEffect, useRef, useState } from 'react'

export type AutoSaveState = 'idle' | 'saving' | 'saved' | 'error'

interface UseAutoSaveOptions<T> {
  values: T
  onSave: (patch: Partial<T>) => Promise<void>
  debounceMs?: number
}

export function useAutoSave<T extends Record<string, unknown>>({
  values,
  onSave,
  debounceMs = 600,
}: UseAutoSaveOptions<T>) {
  const [state, setState] = useState<AutoSaveState>('idle')
  const [lastSavedAt, setLastSavedAt] = useState<number | undefined>()
  const prevValuesRef = useRef<T>(values)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isSavingRef = useRef(false)

  const computeDirty = useCallback((): Partial<T> => {
    const dirty: Partial<T> = {}
    const prev = prevValuesRef.current
    for (const key of Object.keys(values) as (keyof T)[]) {
      if (JSON.stringify(values[key]) !== JSON.stringify(prev[key])) {
        dirty[key] = values[key]
      }
    }
    return dirty
  }, [values])

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    const dirty = computeDirty()
    const hasChanges = Object.keys(dirty).length > 0

    if (!hasChanges) {
      setState((s) => (s === 'saved' ? 'saved' : 'idle'))
      return
    }

    setState('idle')

    timeoutRef.current = setTimeout(() => {
      void (async () => {
        if (isSavingRef.current) return
        isSavingRef.current = true
        setState('saving')
        try {
          await onSave(dirty)
          prevValuesRef.current = { ...values }
          setState('saved')
          setLastSavedAt(Date.now())
        } catch {
          setState('error')
        } finally {
          isSavingRef.current = false
        }
      })()
    }, debounceMs)

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [values, onSave, debounceMs, computeDirty])

  return { state, lastSavedAt }
}
