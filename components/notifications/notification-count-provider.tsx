'use client'

import { useEffect, useSyncExternalStore } from 'react'

import { getSnapshot, subscribe, initStore, teardownStore } from './notification-count-store'

// Stable reference for SSR/initial-render snapshot. Returning a fresh
// object literal here causes useSyncExternalStore to detect a "change"
// on every render and trigger an infinite loop.
const SERVER_SNAPSHOT = { count: 0, plus: false } as const
function getServerSnapshot(): { count: number; plus: boolean } {
  return SERVER_SNAPSHOT
}

/**
 * Hook pour lire le compteur de notifications.
 *
 * Seuls les composants qui appellent ce hook re-render.
 * La navbar (NavbarShell) ne re-render JAMAIS.
 */
export function useNotificationCount() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

/**
 * Initialise le store de compteur avec le userId.
 * À monter dans le layout (au-dessus de la navbar).
 * Ne cause aucun re-render de ses enfants.
 */
export function NotificationCountProvider({ userId }: { userId?: string }) {
  useEffect(() => {
    if (userId) {
      initStore(userId)
    }
    return () => {
      teardownStore()
    }
  }, [userId])

  return null
}
