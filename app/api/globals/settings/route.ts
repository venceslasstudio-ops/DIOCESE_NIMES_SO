import { NextResponse } from 'next/server'
import { getSetting } from '@/lib/payload/getSettings'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/globals/settings
 * Retourne uniquement les flags publics du global Settings.
 * Consommé par le middleware (Edge) pour détecter le mode maintenance.
 * Cache HTTP 60s côté CDN + stale-while-revalidate 5 min.
 */
export async function GET() {
  try {
    const settings = await getSetting()
    return NextResponse.json(
      { enableMaintenance: settings.enableMaintenance ?? false },
      { headers: { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } },
    )
  } catch {
    return NextResponse.json(
      { enableMaintenance: false },
      { headers: { 'Cache-Control': 'public, max-age=10' } },
    )
  }
}
