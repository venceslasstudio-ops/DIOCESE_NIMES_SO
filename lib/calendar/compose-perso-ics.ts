import type { Payload } from 'payload'
import type { Where } from 'payload'
import type { CalendarSources } from './sources-schema'
import { createHash } from 'crypto'
import {
  evenementToVevent,
  formatDtstart,
  formatDtend,
  escapeIcal,
  foldLine,
} from './ics-generator'
import { getEasterDate } from '../utils/liturgical-calendar'
import { addDays, subDays, previousSunday, format } from 'date-fns'
import type { VieParoisse } from '../../payload-types'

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

const MESSE_CATEGORIES = new Set(['messe'])
const EVENEMENT_CATEGORIES = new Set([
  'catechese',
  'reunion',
  'kermesse',
  'pelerinage',
  'concert',
  'formation',
  'adoration',
  'autre',
])

function getCategoryFilter(types: CalendarSources['types']): string[] | null {
  const cats: string[] = []
  if (types.includes('messes')) cats.push(...Array.from(MESSE_CATEGORIES))
  if (types.includes('evenements')) cats.push(...Array.from(EVENEMENT_CATEGORIES))
  // vieParoisse is handled separately via vie-paroisse collection
  if (cats.length === 0) return null
  return cats
}

function vieParoisseToVevent(v: VieParoisse, baseUrl: string): string | null {
  const dateEvenement = v.dateEvenement ? new Date(v.dateEvenement) : null
  if (!dateEvenement) return null
  const uid = `vieparoisse-${String(v.id)}-${format(dateEvenement, 'yyyyMMdd')}@nimes-sud.catholique.fr`
  const typeLabel = v.type === 'deces' ? 'Décès' : v.type === 'mariage' ? 'Mariage' : 'Baptême'
  const summary = `${typeLabel} — ${v.nomPrincipal}`
  const lines = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${format(new Date(), "yyyyMMdd'T'HHmmss")}Z`,
    formatDtstart(dateEvenement, true),
    formatDtend(dateEvenement, true),
    foldLine(`SUMMARY:${escapeIcal(summary)}`),
    v.paroisse && typeof v.paroisse === 'object' && 'nom' in v.paroisse
      ? foldLine(`LOCATION:${escapeIcal(v.paroisse.nom)}`)
      : null,
    foldLine(`URL:${baseUrl}/vie-paroisse/${v.slug ?? ''}`),
    'TRANSP:TRANSPARENT',
    'END:VEVENT',
  ]
  return lines.filter(Boolean).join('\r\n')
}

function liturgiqueEventToVevent(
  date: Date,
  summary: string,
  description: string,
  _baseUrl: string,
): string {
  const uid = `liturgique-${format(date, 'yyyyMMdd')}-${Buffer.from(summary).toString('base64url').slice(0, 8)}@nimes-sud.catholique.fr`
  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${format(new Date(), "yyyyMMdd'T'HHmmss")}Z`,
    `DTSTART;VALUE=DATE:${format(date, 'yyyyMMdd')}`,
    `DTEND;VALUE=DATE:${format(date, 'yyyyMMdd')}`,
    foldLine(`SUMMARY:${escapeIcal(summary)}`),
    foldLine(`DESCRIPTION:${escapeIcal(description)}`),
    'TRANSP:TRANSPARENT',
    'END:VEVENT',
  ].join('\r\n')
}

function buildLiturgicalEvents(now: Date): string[] {
  const currentYear = now.getFullYear()
  const yearsToGenerate = [currentYear, currentYear + 1]
  const rawEvents: { date: Date; summary: string; description: string }[] = []

  for (const year of yearsToGenerate) {
    const easter = getEasterDate(year)
    const ascension = addDays(easter, 39)
    const pentecote = addDays(easter, 49)
    const noel = new Date(year, 11, 25)
    const epiphanie = new Date(year, 0, 6)
    const toussaint = new Date(year, 10, 1)
    const mercrediCendres = subDays(easter, 46)
    const avent1 = noel.getDay() === 0 ? subDays(noel, 28) : subDays(previousSunday(noel), 21)

    rawEvents.push(
      { date: easter, summary: 'Dimanche de Pâques', description: 'Temps Pascal - Blanc' },
      { date: ascension, summary: 'Ascension', description: 'Temps Pascal - Blanc' },
      { date: pentecote, summary: 'Pentecôte', description: 'Rouge' },
      { date: noel, summary: 'Noël', description: 'Temps de Noël - Blanc' },
      { date: epiphanie, summary: 'Épiphanie', description: 'Temps de Noël - Blanc' },
      { date: toussaint, summary: 'Toussaint', description: 'Blanc' },
      {
        date: avent1,
        summary: "1er dimanche de l'Avent",
        description: "Temps de l'Avent - Violet",
      },
      {
        date: mercrediCendres,
        summary: 'Mercredi des Cendres (Début du Carême)',
        description: 'Temps du Carême - Violet',
      },
    )
  }

  const future12mo = new Date(now.getFullYear(), now.getMonth() + 12, now.getDate())
  const filtered = rawEvents.filter(
    (e) => e.date <= future12mo && e.date >= new Date(now.getFullYear(), 0, 1),
  )

  return filtered.map((e) => liturgiqueEventToVevent(e.date, e.summary, e.description, ''))
}

export interface ComposePersoIcsResult {
  body: string
  etag: string
  eventCount: number
}

export async function composePersoIcs(
  payload: Payload,
  sources: CalendarSources,
  userId: number | string | undefined,
  baseUrl: string,
  opts: { now: Date },
): Promise<ComposePersoIcsResult> {
  const now = opts.now
  const past90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
  const future365 = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000)

  const vevents: string[] = []
  const seenUids = new Set<string>()

  function addVevent(v: string) {
    const uidMatch = /^UID:(.+)$/m.exec(v)
    if (uidMatch?.[1]) {
      const uid = uidMatch[1]
      if (seenUids.has(uid)) return
      seenUids.add(uid)
    }
    vevents.push(v)
  }

  // ── Paroisse events ─────────────────────────────────────────
  if (sources.paroisses.length > 0) {
    const paroisseIds = sources.paroisses

    // Evenements (messes + evenements)
    const categories = getCategoryFilter(sources.types)
    if (categories && categories.length > 0) {
      const andClauses: Where[] = [
        { statut: { equals: 'published' } },
        { dateDebut: { greater_than_equal: past90.toISOString() } },
        { dateDebut: { less_than_equal: future365.toISOString() } },
        { 'paroisses.slug': { in: paroisseIds } },
        { categorie: { in: categories } },
      ]

      const res = await payload.find({
        collection: 'evenements',
        where: { and: andClauses },
        sort: 'dateDebut',
        limit: 500,
        depth: 1,
      })

      for (const doc of res.docs) {
        addVevent(evenementToVevent(doc, baseUrl))
      }
    }

    // VieParoisse (vieParoisse type)
    if (sources.types.includes('vieParoisse')) {
      const vpRes = await payload.find({
        collection: 'vie-paroisse',
        where: {
          and: [
            { statut: { equals: 'published' } },
            { consentementPublication: { equals: true } },
            { dateEvenement: { greater_than_equal: past90.toISOString() } },
            { dateEvenement: { less_than_equal: future365.toISOString() } },
            { 'paroisse.slug': { in: paroisseIds } },
          ],
        },
        sort: 'dateEvenement',
        limit: 500,
        depth: 1,
      })

      for (const doc of vpRes.docs) {
        const v = vieParoisseToVevent(doc, baseUrl)
        if (v) addVevent(v)
      }
    }
  }

  // ── Liturgical ──────────────────────────────────────────────
  if (sources.liturgique) {
    const liturgicalVevents = buildLiturgicalEvents(now)
    for (const v of liturgicalVevents) {
      addVevent(v)
    }
  }

  // ── Inscriptions ────────────────────────────────────────────
  if (sources.inscriptions && userId !== undefined) {
    const inscRes = await payload.find({
      collection: 'inscriptions',
      where: {
        and: [{ utilisateur: { equals: userId } }, { statut: { equals: 'active' } }],
      },
      sort: '-createdAt',
      limit: 200,
      depth: 2,
    })

    for (const insc of inscRes.docs) {
      const ev = insc.evenement
      if (ev && typeof ev === 'object' && 'id' in ev) {
        const evenement = ev
        if (evenement.statut === 'published') {
          addVevent(evenementToVevent(evenement, baseUrl))
        }
        if (evenement.statut === 'annule') {
          // Include cancelled events with STATUS:CANCELLED so external calendars know
          const dateDebut = new Date(evenement.dateDebut)
          const dateFin = evenement.dateFin
            ? new Date(evenement.dateFin)
            : new Date(dateDebut.getTime() + 60 * 60 * 1000)
          const uid = `${String(evenement.id)}-${format(dateDebut, 'yyyyMMdd')}@nimes-sud.catholique.fr`
          const lines = [
            'BEGIN:VEVENT',
            `UID:${uid}`,
            `DTSTAMP:${format(new Date(), "yyyyMMdd'T'HHmmss")}Z`,
            formatDtstart(dateDebut),
            formatDtend(dateFin),
            foldLine(`SUMMARY:${escapeIcal(evenement.titre)} (ANNULÉ)`),
            evenement.lieu ? foldLine(`LOCATION:${escapeIcal(evenement.lieu)}`) : null,
            foldLine(`URL:${baseUrl}/communaute/calendrier/${evenement.slug ?? ''}`),
            `CATEGORIES:${evenement.categorie}`,
            'STATUS:CANCELLED',
            'END:VEVENT',
          ]
          const v = lines.filter(Boolean).join('\r\n')
          addVevent(v)
        }
      }
    }
  }

  const body = [
    'BEGIN:VCALENDAR',
    'PRODID:-//Paroisses Nîmes Sud-Ouest//Personal Calendar 1.0//FR',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Mon calendrier paroissial',
    'X-WR-TIMEZONE:Europe/Paris',
    VTIMEZONE_PARIS,
    ...vevents,
    'END:VCALENDAR',
  ]
    .filter((line) => line.trim() !== '')
    .join('\r\n')

  return {
    body,
    etag: `"${createHash('sha256').update(body, 'utf8').digest('hex')}"`,
    eventCount: vevents.length,
  }
}
