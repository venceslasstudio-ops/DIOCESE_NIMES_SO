import { createHash } from 'crypto'
import type { Evenement } from '@/payload-types'
import { format } from 'date-fns'

const VTIMEZONE_PARIS = `BEGIN:VTIMEZONE
TZID:Europe/Paris
BEGIN:DAYLIGHT
TZOFFSETFROM:+0100
TZOFFSETTO:+0200
TZNAME:CEST
DTSTART:19700329T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:+0200
TZOFFSETTO:+0100
TZNAME:CET
DTSTART:19701025T030000
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
END:STANDARD
END:VTIMEZONE`

export function foldLine(line: string): string {
  const bytes = Buffer.from(line, 'utf8')
  if (bytes.length <= 75) return line
  const chunks: string[] = []
  let pos = 0
  let first = true
  while (pos < bytes.length) {
    const limit = first ? 75 : 74
    chunks.push(bytes.subarray(pos, pos + limit).toString('utf8'))
    pos += limit
    first = false
  }
  return chunks.join('\r\n ')
}

export function escapeIcal(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '')
}

export function formatDtstart(date: Date, allDay = false): string {
  if (allDay) return `DTSTART;VALUE=DATE:${format(date, 'yyyyMMdd')}`
  return `DTSTART;TZID=Europe/Paris:${format(date, "yyyyMMdd'T'HHmmss")}`
}

export function formatDtend(date: Date, allDay = false): string {
  if (allDay) return `DTEND;VALUE=DATE:${format(date, 'yyyyMMdd')}`
  return `DTEND;TZID=Europe/Paris:${format(date, "yyyyMMdd'T'HHmmss")}`
}

export function evenementToVevent(e: Evenement, baseUrl: string): string {
  const dateDebut = new Date(e.dateDebut)
  const dateFin = e.dateFin ? new Date(e.dateFin) : new Date(dateDebut.getTime() + 60 * 60 * 1000)
  const uid = `${String(e.id)}-${format(dateDebut, 'yyyyMMdd')}@nimes-sud.catholique.fr`
  const slugUrl = e.slug ?? ''

  const lines = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${format(new Date(), "yyyyMMdd'T'HHmmss")}Z`,
    formatDtstart(dateDebut),
    formatDtend(dateFin),
    foldLine(`SUMMARY:${escapeIcal(e.titre)}`),
    e.lieu ? foldLine(`LOCATION:${escapeIcal(e.lieu)}`) : null,
    foldLine(`URL:${baseUrl}/communaute/calendrier/${slugUrl}`),
    `CATEGORIES:${e.categorie}`,
    e.rrule ? `RRULE:${e.rrule}` : null,
    `STATUS:${e.statut === 'annule' ? 'CANCELLED' : 'CONFIRMED'}`,
    'END:VEVENT',
  ]

  return lines.filter(Boolean).join('\r\n')
}

export function generateParoisseIcs(
  slug: string,
  evenements: Evenement[],
  paroisseNom: string,
  baseUrl: string,
): string {
  const calName =
    slug === 'toutes' ? 'Toutes les paroisses — Événements' : `${paroisseNom} — Événements`
  const vevents = evenements.map((e) => evenementToVevent(e, baseUrl)).join('\r\n')

  return [
    'BEGIN:VCALENDAR',
    'PRODID:-//Paroisses Nîmes Sud-Ouest//Calendar 1.0//FR',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${calName}`,
    'X-WR-TIMEZONE:Europe/Paris',
    VTIMEZONE_PARIS,
    vevents,
    'END:VCALENDAR',
  ]
    .filter((line) => line.trim() !== '')
    .join('\r\n')
}

export interface LiturgicalIcsEvent {
  date: Date
  summary: string
  description: string
  allDay: boolean
}

export function generateLiturgiqueIcs(events: LiturgicalIcsEvent[], _baseUrl: string): string {
  const vevents = events
    .map((e) => {
      const uid = `liturgique-${format(e.date, 'yyyyMMdd')}-${Buffer.from(e.summary).toString('base64url').slice(0, 8)}@nimes-sud.catholique.fr`
      return [
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${format(new Date(), "yyyyMMdd'T'HHmmss")}Z`,
        e.allDay ? `DTSTART;VALUE=DATE:${format(e.date, 'yyyyMMdd')}` : formatDtstart(e.date),
        e.allDay ? `DTEND;VALUE=DATE:${format(e.date, 'yyyyMMdd')}` : formatDtend(e.date),
        foldLine(`SUMMARY:${escapeIcal(e.summary)}`),
        foldLine(`DESCRIPTION:${escapeIcal(e.description)}`),
        'TRANSP:TRANSPARENT',
        'END:VEVENT',
      ].join('\r\n')
    })
    .join('\r\n')

  return [
    'BEGIN:VCALENDAR',
    'PRODID:-//Paroisses Nîmes Sud-Ouest//Calendar 1.0//FR',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Calendrier Liturgique',
    'X-WR-TIMEZONE:Europe/Paris',
    VTIMEZONE_PARIS,
    vevents,
    'END:VCALENDAR',
  ]
    .filter((line) => line.trim() !== '')
    .join('\r\n')
}

export function hashContent(content: string): string {
  return createHash('md5').update(content, 'utf8').digest('hex')
}
