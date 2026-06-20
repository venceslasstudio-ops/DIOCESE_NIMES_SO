import { NextResponse } from 'next/server'

import { getLecturesDuJour, getOfficeDuJour } from '@/lib/aelf/get-lectures'
import { isOfficeName } from '@/lib/aelf/types'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Proxy AELF côté app — matché par le service worker (StaleWhileRevalidate
 * 24h sur /api/aelf/lectures, cf. app/sw.ts) pour rendre les lectures du
 * jour disponibles hors-ligne. `?office=laudes|vepres|complies` pour la
 * Liturgie des Heures, sinon la messe.
 */
export async function GET(request: Request, { params }: { params: Promise<{ date: string }> }) {
  const { date } = await params
  if (!DATE_RE.test(date)) {
    return NextResponse.json({ error: 'Format de date invalide (YYYY-MM-DD)' }, { status: 400 })
  }

  const office = new URL(request.url).searchParams.get('office')

  const data = office
    ? isOfficeName(office)
      ? await getOfficeDuJour(office, date)
      : null
    : await getLecturesDuJour(date)

  if (office && !isOfficeName(office)) {
    return NextResponse.json({ error: 'Office inconnu' }, { status: 400 })
  }
  if (data === null) {
    return NextResponse.json({ error: 'Textes indisponibles' }, { status: 503 })
  }

  return NextResponse.json(data, {
    headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
  })
}
