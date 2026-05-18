import { NextResponse } from 'next/server'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { generateLiturgiqueIcs, hashContent } from '@/lib/calendar/ics-generator'
import { getEasterDate } from '@/lib/utils/liturgical-calendar'
import { addDays, subDays, previousSunday } from 'date-fns'
import { headers } from 'next/headers'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const h = await headers()
  const ip = h.get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`ics:${ip}`, 60, 60)

  if (!allowed) {
    return new NextResponse('Too Many Requests', {
      status: 429,
      headers: { 'Content-Type': 'text/plain', 'Retry-After': '60' },
    })
  }

  const now = new Date()
  const currentYear = now.getFullYear()
  const events = []

  // Generate for current year and next year to cover next 12 months
  const yearsToGenerate = [currentYear, currentYear + 1]

  for (const year of yearsToGenerate) {
    const easter = getEasterDate(year)
    const ascension = addDays(easter, 39)
    const pentecote = addDays(easter, 49)
    const noel = new Date(year, 11, 25)
    const epiphanie = new Date(year, 0, 6)
    const toussaint = new Date(year, 10, 1)
    const mercrediCendres = subDays(easter, 46)

    const avent1 = noel.getDay() === 0 ? subDays(noel, 28) : subDays(previousSunday(noel), 21)

    events.push({
      date: easter,
      summary: 'Dimanche de Pâques',
      description: 'Temps Pascal - Blanc',
      allDay: true,
    })

    events.push({
      date: ascension,
      summary: 'Ascension',
      description: 'Temps Pascal - Blanc',
      allDay: true,
    })

    events.push({
      date: pentecote,
      summary: 'Pentecôte',
      description: 'Rouge',
      allDay: true,
    })

    events.push({
      date: noel,
      summary: 'Noël',
      description: 'Temps de Noël - Blanc',
      allDay: true,
    })

    events.push({
      date: epiphanie,
      summary: 'Épiphanie',
      description: 'Temps de Noël - Blanc',
      allDay: true,
    })

    events.push({
      date: toussaint,
      summary: 'Toussaint',
      description: 'Blanc',
      allDay: true,
    })

    events.push({
      date: avent1,
      summary: "1er dimanche de l'Avent",
      description: "Temps de l'Avent - Violet",
      allDay: true,
    })

    events.push({
      date: mercrediCendres,
      summary: 'Mercredi des Cendres (Début du Carême)',
      description: 'Temps du Carême - Violet',
      allDay: true,
    })
  }

  // Filter events past 12 months from now
  const future12mo = new Date(now.getFullYear(), now.getMonth() + 12, now.getDate())
  const filteredEvents = events.filter(
    (e) => e.date <= future12mo && e.date >= new Date(now.getFullYear(), 0, 1),
  )

  const baseUrl = new URL(req.url).origin
  const icsContent = generateLiturgiqueIcs(filteredEvents, baseUrl)
  const etag = `"${hashContent(icsContent)}"`

  const incomingEtag = req.headers.get('if-none-match')
  if (incomingEtag === etag) {
    return new NextResponse(null, { status: 304 })
  }

  return new NextResponse(icsContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="liturgique.ics"',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      ETag: etag,
    },
  })
}
