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
  precacheEntries: self.__SW_MANIFEST,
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
    // 0. Calendrier App Shell - StaleWhileRevalidate 24h
    {
      matcher: ({ url }) => url.pathname.startsWith('/communaute/calendrier'),
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'calendrier-shell-cache',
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

// Push Notifications listener (Stub AC-13)
self.addEventListener('push', (event) => {
  if (event.data) {
    const data = event.data.json()
    event.waitUntil(
      self.registration.showNotification(data.title || 'Nîmes Sud-Ouest', {
        body: data.body || 'Nouvelle notification',
        icon: '/icons/manifest-icon-192.png',
      }),
    )
  }
})
