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

    // Si un SW contrôle déjà la page, tout changement de contrôleur = une MAJ
    // qui vient de s'activer (skipWaiting + clientsClaim dans app/sw.ts). On
    // recharge UNE fois pour reprendre le shell/CSS/JS de la nouvelle version.
    // Sans ça, après un déploiement l'onglet PWA gardé ouvert continue de
    // référencer des assets purgés → CSS cassé jusqu'au hard refresh (que les
    // utilisateurs âgés ne savent pas faire). Garde anti-boucle + uniquement si
    // un contrôleur préexistait (évite un reload inutile à la 1ʳᵉ installation).
    const hadController = Boolean(navigator.serviceWorker.controller)
    let refreshing = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing || !hadController) return
      refreshing = true
      window.location.reload()
    })

    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        // Cherche activement une nouvelle version à l'ouverture (cas PWA
        // standalone : l'onglet est rouvert longtemps après le déploiement).
        void registration.update().catch(() => undefined)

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
