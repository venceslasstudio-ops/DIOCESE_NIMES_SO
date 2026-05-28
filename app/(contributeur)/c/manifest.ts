import type { MetadataRoute } from 'next'

export const dynamic = 'force-dynamic'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Espace contributeur — Nîmes Sud-Ouest',
    short_name: 'NSO Contributeur',
    description:
      'Espace de production paroissial — prêtres, contributeurs, modérateurs, secrétaires.',
    start_url: '/c',
    scope: '/c/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F4EFE7',
    theme_color: '#1C322D',
    lang: 'fr',
    dir: 'ltr',
    categories: ['productivity', 'utilities'],
    icons: [
      {
        src: '/icons/icon-source-contributeur-1024.png',
        sizes: '1024x1024',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-source-contributeur-1024.png',
        sizes: '1024x1024',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
