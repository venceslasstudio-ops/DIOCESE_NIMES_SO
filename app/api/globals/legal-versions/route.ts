import { NextResponse } from 'next/server'

import { getCurrentLegalVersions } from '@/lib/legal/get-current-versions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/globals/legal-versions
 * Retourne les versions courantes des documents légaux.
 * Cache 60s (cf. getCurrentLegalVersions unstable_cache).
 * Consommé par le middleware pour détecter les major bumps.
 */
export async function GET() {
  const versions = await getCurrentLegalVersions()
  return NextResponse.json(versions, {
    headers: {
      'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
    },
  })
}
