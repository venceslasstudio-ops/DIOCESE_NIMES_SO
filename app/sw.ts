// @ts-nocheck — SW types: Serwist handler strings + SW globals are incompatible with strict lib

import { defaultCache } from '@serwist/next/worker'
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist'
import { Serwist } from 'serwist'

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined
  }
}

declare const self: WorkerGlobalScope

const serwist = new Serwist({
  precacheEntries: [
    ...(self.__SW_MANIFEST ?? []),
    // Garantit /offline disponible dès le premier chargement, indépendamment
    // des assets découverts par Serwist au build.
    { url: '/offline', revision: '1' },
  ],
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  fallbacks: {
    entries: [
      {
        url: '/offline',
        matcher({ request }) {
          return request.destination === 'document'
        },
      },
    ],
  },
  runtimeCaching: [
    // 0. Calendrier App Shell - NetworkFirst : frais en ligne (évite de servir
    //    un HTML périmé référençant des assets purgés après un déploiement),
    //    repli sur le cache hors-ligne. Timeout court pour rester réactif.
    {
      matcher: ({ url }) => url.pathname.startsWith('/communaute/calendrier'),
      handler: 'NetworkFirst',
      options: {
        cacheName: 'calendrier-shell-cache',
        networkTimeoutSeconds: 3,
        expiration: {
          maxEntries: 10,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        },
      },
    },
    // 1. App shell & static assets (CSS/JS) - StaleWhileRevalidate 7d
    {
      matcher: ({ request, url }) =>
        request.destination === 'style' ||
        request.destination === 'script' ||
        url.pathname.startsWith('/_next/static/'),
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'static-assets-cache',
        expiration: {
          maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
        },
      },
    },
    // 2. Fonts - CacheFirst 30d, max 30
    {
      matcher: ({ request, url }) =>
        request.destination === 'font' || url.pathname.startsWith('/_next/static/media/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'fonts-cache',
        expiration: {
          maxEntries: 30,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
        },
      },
    },
    // 3. Lectures AELF - StaleWhileRevalidate 24h, max 30
    {
      matcher: ({ url }) => url.pathname.startsWith('/api/aelf/lectures'),
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'aelf-lectures-cache',
        expiration: {
          maxEntries: 30,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        },
      },
    },
    // 4. Horaires paroisses - StaleWhileRevalidate 24h, max 5
    {
      matcher: ({ url }) => url.pathname.startsWith('/api/paroisses/horaires'),
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'paroisses-horaires-cache',
        expiration: {
          maxEntries: 5,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        },
      },
    },
    // 5. Annonces récentes - StaleWhileRevalidate 1h, max 20
    {
      matcher: ({ url }) => url.pathname.startsWith('/api/annonces/recent'),
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'annonces-recentes-cache',
        expiration: {
          maxEntries: 20,
          maxAgeSeconds: 60 * 60, // 1 hour
        },
      },
    },
    // 6. Images - CacheFirst 30d, max 100
    {
      matcher: ({ request }) => request.destination === 'image',
      handler: 'CacheFirst',
      options: {
        cacheName: 'images-cache',
        expiration: {
          maxEntries: 100,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
        },
      },
    },
    // 7. API dynamique (fallback) - NetworkFirst 1h, timeout 3s, max 50
    {
      matcher: ({ url }) => url.pathname.startsWith('/api/'),
      handler: 'NetworkFirst',
      options: {
        cacheName: 'api-dynamic-cache',
        networkTimeoutSeconds: 3,
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 60 * 60, // 1 hour
        },
      },
    },
    // Incorporer le caching par défaut de Serwist pour Next.js (si besoin)
    ...defaultCache,
  ],
})

serwist.addEventListeners()

// Push Notifications — affiche la notif et porte l'URL cible dans `data`
self.addEventListener('push', (event) => {
  if (!event.data) return
  const data = event.data.json() as {
    title?: string
    body?: string
    url?: string
    tag?: string
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Nîmes Sud-Ouest', {
      body: data.body || 'Nouvelle notification',
      icon: '/icons/manifest-icon-192.png',
      badge: '/icons/manifest-icon-192.png',
      tag: data.tag,
      data: { url: data.url ?? '/notifications' },
    }),
  )
})

// Au clic : focus l'onglet existant ou ouvre l'URL transportée par la notif
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url =
    (event.notification.data && (event.notification.data as { url?: string }).url) ||
    '/notifications'
  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      const existing = allClients.find((c) => c.url.startsWith(self.registration.scope))
      if (existing) {
        await existing.focus()
        if ('navigate' in existing) {
          try {
            await existing.navigate(url)
          } catch {
            // navigate refusé (cross-origin / bfcache) : ouvrir nouvelle fenêtre
            await self.clients.openWindow(url)
          }
        }
        return
      }
      await self.clients.openWindow(url)
    })(),
  )
})

// Best-effort telemetry de dismissal (silent si offline / endpoint absent)
self.addEventListener('notificationclose', (event) => {
  const tag = event.notification.tag ?? 'unknown'
  fetch('/api/notifications/dismissed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tag, at: Date.now() }),
    keepalive: true,
  }).catch(() => {})
})
