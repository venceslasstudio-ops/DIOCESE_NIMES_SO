/**
 * Story 4 — ICS RFC 5545 conformance
 *
 * Vérifie la conformité RFC 5545 des endpoints .ics :
 * - VTIMEZONE Europe/Paris avec règles DST correctes
 * - CRLF (\r\n) comme terminateur de ligne
 * - Escape des virgules/points-virgules dans SUMMARY/DESCRIPTION
 * - UID stables entre deux appels
 * - Expansion des RRULE (au moins 3 occurrences sur 3 mois)
 * - Parsabilité sans erreur par ical.js
 *
 * NOTE : Ces tests ciblent un serveur en cours d'exécution (BASE_URL).
 * Si la DB est vide, les assertions RRULE/UID sont marquées en skip.
 */

import { test, expect } from '@playwright/test'
// lint-clock: no freezeAt needed (ICS conformance tests validate static format, not calendar rendering)
import ICAL from 'ical.js'

// ─── Helpers ────────────────────────────────────────────────────────────────

function parseIcs(raw: string): ICAL.Component {
  // ICAL.parse retourne un jCal array (any[]) — c'est l'API publique de ical.js
  const jcal = ICAL.parse(raw) as unknown[]
  return new ICAL.Component(jcal)
}

function getAllVEvents(component: ICAL.Component): ICAL.Component[] {
  return component.getAllSubcomponents('vevent')
}

function getAllVTimezones(component: ICAL.Component): ICAL.Component[] {
  return component.getAllSubcomponents('vtimezone')
}

// ─── Tests endpoint /api/calendar/bethleem.ics ───────────────────────────

test.describe('ICS RFC 5545 — /api/calendar/bethleem.ics', () => {
  let raw1 = ''
  let raw2 = ''

  test.beforeAll(async ({ request }) => {
    const r1 = await request.get('/api/calendar/bethleem.ics')
    expect(r1.status()).toBe(200)
    raw1 = await r1.text()

    const r2 = await request.get('/api/calendar/bethleem.ics')
    expect(r2.status()).toBe(200)
    raw2 = await r2.text()
  })

  test('Content-Type text/calendar', async ({ request }) => {
    const r = await request.get('/api/calendar/bethleem.ics')
    expect(r.headers()['content-type']).toContain('text/calendar')
  })

  test('CRLF terminators (\\r\\n) RFC 5545 §3.1', () => {
    const lines = raw1.split('\r\n')
    expect(lines.length).toBeGreaterThan(3)
    const bareNewlines = raw1.replace(/\\n/g, '').match(/(?<!\r)\n/g)
    expect(bareNewlines).toBeNull()
  })

  test('parse sans erreur via ical.js', () => {
    expect(() => parseIcs(raw1)).not.toThrow()
  })

  test('VCALENDAR root présent', () => {
    const c = parseIcs(raw1)
    expect(c.name).toBe('vcalendar')
  })

  test('VTIMEZONE Europe/Paris présent', () => {
    const c = parseIcs(raw1)
    const tz = getAllVTimezones(c).find((t) => t.getFirstPropertyValue('tzid') === 'Europe/Paris')
    expect(tz).toBeDefined()
  })

  test('VTIMEZONE DAYLIGHT offset +0200, STANDARD offset +0100', () => {
    const c = parseIcs(raw1)
    const tz = getAllVTimezones(c).find((t) => t.getFirstPropertyValue('tzid') === 'Europe/Paris')
    expect(tz).toBeDefined()
    if (!tz) return
    const daylight = tz.getFirstSubcomponent('daylight')
    const standard = tz.getFirstSubcomponent('standard')
    expect(daylight, 'DAYLIGHT manquant dans VTIMEZONE').not.toBeNull()
    expect(standard, 'STANDARD manquant dans VTIMEZONE').not.toBeNull()
    if (daylight) expect(String(daylight.getFirstPropertyValue('tzoffsetto'))).toBe('+0200')
    if (standard) expect(String(standard.getFirstPropertyValue('tzoffsetto'))).toBe('+0100')
  })

  test('UIDs stables entre deux appels consécutifs', () => {
    const c1 = parseIcs(raw1)
    const c2 = parseIcs(raw2)
    const uids1 = getAllVEvents(c1)
      .map((e) => String(e.getFirstPropertyValue('uid')))
      .sort()
    const uids2 = getAllVEvents(c2)
      .map((e) => String(e.getFirstPropertyValue('uid')))
      .sort()
    expect(uids1).toEqual(uids2)
  })

  test('tous les VEVENT ont un UID non-vide', () => {
    const c = parseIcs(raw1)
    const vevents = getAllVEvents(c)
    for (const vevent of vevents) {
      const uid = vevent.getFirstPropertyValue('uid')
      expect(uid, 'VEVENT sans UID').toBeTruthy()
    }
  })

  test('RRULE : au moins 3 occurrences sur 3 mois (si événements récurrents présents)', () => {
    const c = parseIcs(raw1)
    const vevents = getAllVEvents(c)

    const recurrents = vevents.filter((e) => e.getFirstProperty('rrule') !== null)

    if (recurrents.length === 0) {
      test.skip(true, 'Aucun événement récurrent dans le calendrier')
      return
    }

    const now = new Date()
    const end3Months = new Date(now.getFullYear(), now.getMonth() + 3, now.getDate())

    let hasAtLeast3 = false

    for (const vevent of recurrents) {
      try {
        const event = new ICAL.Event(vevent)
        const iterator = event.iterator()
        const occurrences: ICAL.Time[] = []

        // iterator.next() est typé ICAL.Time mais retourne null en pratique
        // quand la récurrence est épuisée — on itère avec un compteur de sécurité
        for (let k = 0; k < 10; k++) {
          const occ = iterator.next()

          if (!occ) break
          const js = occ.toJSDate()
          if (js > end3Months) break
          occurrences.push(occ)
        }

        if (occurrences.length >= 3) {
          hasAtLeast3 = true
          break
        }
      } catch {
        // Événement récurrent non parsable — on continue avec le suivant
      }
    }

    expect(
      hasAtLeast3,
      'Aucun événement récurrent ne produit 3+ occurrences sur les 3 prochains mois',
    ).toBe(true)
  })

  test('escape virgules dans SUMMARY : aucune virgule non-escapée', () => {
    const summaryLines = raw1.split('\r\n').filter((l) => l.startsWith('SUMMARY:'))
    for (const line of summaryLines) {
      const value = line.slice('SUMMARY:'.length)
      const unescapedComma = /(?<!\\),/.test(value)
      expect(unescapedComma, `Virgule non escapée dans SUMMARY: ${value}`).toBe(false)
    }
  })

  test('escape points-virgules dans SUMMARY/DESCRIPTION', () => {
    const summaryLines = raw1.split('\r\n').filter((l) => /^(SUMMARY|DESCRIPTION):/.exec(l))
    for (const line of summaryLines) {
      const value = line.slice(line.indexOf(':') + 1)
      const unescapedSemicolon = /(?<!\\);/.test(value)
      expect(unescapedSemicolon, `Point-virgule non escapé dans : ${line}`).toBe(false)
    }
  })
})

// ─── Tests endpoint /api/calendar/liturgique.ics ────────────────────────

test.describe('ICS RFC 5545 — /api/calendar/liturgique (ou .ics)', () => {
  let raw = ''

  test.beforeAll(async ({ request }) => {
    const r = await request.get('/api/calendar/liturgique')
    if (r.status() === 404) {
      const r2 = await request.get('/api/calendar/liturgique.ics')
      if (r2.status() !== 200) {
        raw = ''
        return
      }
      raw = await r2.text()
    } else {
      expect(r.status()).toBe(200)
      raw = await r.text()
    }
  })

  test('Content-Type text/calendar', async ({ request }) => {
    const r = await request.get('/api/calendar/liturgique')
    if (r.status() === 404) {
      test.skip(true, 'Endpoint calendrier liturgique non disponible')
      return
    }
    expect(r.headers()['content-type']).toContain('text/calendar')
  })

  test('parse sans erreur via ical.js', () => {
    if (!raw) {
      test.skip(true, 'Données ICS non récupérées')
      return
    }
    expect(() => parseIcs(raw)).not.toThrow()
  })

  test('VCALENDAR root présent', () => {
    if (!raw) {
      test.skip(true, 'Données ICS non récupérées')
      return
    }
    const c = parseIcs(raw)
    expect(c.name).toBe('vcalendar')
  })

  test('CRLF terminators (\\r\\n) RFC 5545 §3.1', () => {
    if (!raw) {
      test.skip(true, 'Données ICS non récupérées')
      return
    }
    const bareNewlines = raw.replace(/\\n/g, '').match(/(?<!\r)\n/g)
    expect(bareNewlines).toBeNull()
  })

  test('contient au moins un VEVENT liturgique', () => {
    if (!raw) {
      test.skip(true, 'Données ICS non récupérées')
      return
    }
    const c = parseIcs(raw)
    const vevents = getAllVEvents(c)
    expect(vevents.length).toBeGreaterThan(0)
  })

  test('tous les VEVENT liturgiques ont un UID stable (format liturgique-YYYYMMDD-*)', () => {
    if (!raw) {
      test.skip(true, 'Données ICS non récupérées')
      return
    }
    const c = parseIcs(raw)
    const vevents = getAllVEvents(c)
    for (const vevent of vevents) {
      const uid = String(vevent.getFirstPropertyValue('uid') ?? '')
      expect(uid).toMatch(/liturgique-\d{8}-.+@nimes-sud\.catholique\.fr/)
    }
  })
})
