import type { MetadataRoute } from 'next'

export const dynamic = 'force-dynamic'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Espace contributeur · Nîmes Sud-Ouest',
    short_name: 'NSO Contributeur',
    description:
      'Espace de production paroissial : prêtres, contributeurs, modérateurs, secrétaires.',
    // `start_url` doit être DANS le scope ('/c/' exclurait '/c' lui-même).
    start_url: '/c',
    scope: '/c',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#FFFFFF',
    theme_color: '#FFFFFF',
    lang: 'fr',
    dir: 'ltr',
    categories: ['productivity', 'utilities'],
    icons: [
      {
        src: '/icons/icon-contributeur-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-contributeur-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-contributeur-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
