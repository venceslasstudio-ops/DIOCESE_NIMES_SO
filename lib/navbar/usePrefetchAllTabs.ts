'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

const ALL_TABS = ['/', '/prier', '/communaute', '/notifications', '/parametres'] as const

type IdleCb = (cb: () => void) => number

/**
 * Au mount, demande a Next.js de prefetch les 5 routes principales en arriere
 * plan, en utilisant `requestIdleCallback` (fallback `setTimeout 200ms`) pour
 * ne pas concurrencer le first paint.
 *
 * Idempotent — reappele Next.js, qui de-duplique.
 */
export function usePrefetchAllTabs(): void {
  const router = useRouter()

  useEffect(() => {
    if (typeof window === 'undefined') return

    const idle: IdleCb =
      (window as unknown as { requestIdleCallback?: IdleCb }).requestIdleCallback ??
      ((cb) => window.setTimeout(cb, 200))

    let cancelled = false
    const handle = idle(() => {
      if (cancelled) return
      for (const href of ALL_TABS) {
        try {
          const result: unknown = router.prefetch(href)
          if (result && typeof result === 'object' && 'then' in result) {
            void (result as Promise<unknown>).catch(() => {})
          }
        } catch {
          // best-effort — swallow sync throws (offline, route not yet built)
        }
      }
    })

    return () => {
      cancelled = true
      const cancelIdle = (window as unknown as { cancelIdleCallback?: (h: number) => void })
        .cancelIdleCallback
      if (cancelIdle) cancelIdle(handle)
      else window.clearTimeout(handle)
    }
  }, [router])
}
