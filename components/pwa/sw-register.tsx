'use client'

import { useEffect } from 'react'

const SW_UPDATE_EVENT = 'sw-update-available'

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    if (process.env.NODE_ENV === 'development') {
      // Dev mode: nuke any leftover SW + caches from a previous prod build.
      // Without this, iPhones that installed the PWA in production then hit
      // the dev server keep serving stale HTML and crash React hydration.
      void (async () => {
        try {
          const registrations = await navigator.serviceWorker.getRegistrations()
          await Promise.all(registrations.map((r) => r.unregister()))
        } catch {
          // best-effort
        }
        try {
          if (typeof caches !== 'undefined') {
            const keys = await caches.keys()
            await Promise.all(keys.map((k) => caches.delete(k)))
          }
        } catch {
          // best-effort
        }
      })()
      return
    }

    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing
          if (!installingWorker) return

          installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
              window.dispatchEvent(new CustomEvent(SW_UPDATE_EVENT))
            }
          })
        })
      })
      .catch((err: unknown) => {
        console.warn('[SW] Registration failed:', err)
      })
  }, [])

  return null
}
