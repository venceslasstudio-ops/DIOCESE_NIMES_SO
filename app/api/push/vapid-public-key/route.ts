import { NextResponse } from 'next/server'

import { getVapidPublicKey } from '@/lib/push/vapid'

export const dynamic = 'force-dynamic'

/**
 * GET /api/push/vapid-public-key
 * Retourne la clé VAPID publique pour l'enregistrement côté client.
 *
 * Pas d'authentification requise (clé publique).
 * Cache CDN : public, max-age=3600, s-maxage=86400.
 * Si clé absente → 503 { error: 'push_unavailable' } (jamais 500).
 */
export function GET() {
  try {
    const publicKey = getVapidPublicKey()
    return NextResponse.json(
      { publicKey },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=3600, s-maxage=86400',
        },
      },
    )
  } catch {
    return NextResponse.json(
      { error: 'push_unavailable' },
      {
        status: 503,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    )
  }
}
