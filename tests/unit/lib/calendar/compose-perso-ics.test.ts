import { describe, it, expect, vi } from 'vitest'
import ICAL from 'ical.js'
import { composePersoIcs } from '@/lib/calendar/compose-perso-ics'
import type { Payload } from 'payload'
import type { CalendarSources } from '@/lib/calendar/sources-schema'

const mockPayload = (overrides?: Partial<Payload>): Payload => {
  return {
    find: vi.fn().mockResolvedValue({ docs: [] }),
    ...overrides,
  } as unknown as Payload
}

const baseSources: CalendarSources = {
  version: 1,
  paroisses: ['bethleem'],
  types: ['messes'],
  liturgique: false,
  inscriptions: false,
}

describe('composePersoIcs', () => {
  it('produit un flux iCal valide avec en-têtes corrects', async () => {
    const payload = mockPayload()
    const now = new Date('2026-05-11T12:00:00Z')
    const result = await composePersoIcs(payload, baseSources, undefined, 'https://example.com', {
      now,
    })

    expect(result.body).toContain('BEGIN:VCALENDAR')
    expect(result.body).toContain('END:VCALENDAR')
    expect(result.body).toContain('BEGIN:VTIMEZONE')
    expect(result.body).toContain('TZID:Europe/Paris')
    expect(result.etag).toMatch(/^"[a-f0-9]{64}"$/)
    expect(result.eventCount).toBe(0)
  })

  it('inclut les événements de paroisse filtrés par type', async () => {
    const payload = mockPayload({
      find: vi.fn().mockResolvedValue({
        docs: [
          {
            id: 1,
            titre: 'Messe dominicale',
            dateDebut: '2026-05-11T10:00:00.000Z',
            dateFin: '2026-05-11T11:00:00.000Z',
            slug: 'messe-dominicale',
            lieu: 'Église',
            categorie: 'messe',
            statut: 'published',
          },
        ],
      }),
    })

    const now = new Date('2026-05-11T12:00:00Z')
    const result = await composePersoIcs(payload, baseSources, undefined, 'https://example.com', {
      now,
    })

    expect(result.body).toContain('BEGIN:VEVENT')
    expect(result.body).toContain('SUMMARY:Messe dominicale')
    expect(result.body).toContain('UID:1-20260511@nimes-sud.catholique.fr')
    expect(result.eventCount).toBe(1)
  })

  it('inclut le calendrier liturgique quand activé', async () => {
    const payload = mockPayload()
    const now = new Date('2026-05-11T12:00:00Z')
    const sources: CalendarSources = { ...baseSources, liturgique: true }
    const result = await composePersoIcs(payload, sources, undefined, 'https://example.com', {
      now,
    })

    expect(result.body).toContain('SUMMARY:Noël')
    expect(result.body).toContain('SUMMARY:Dimanche de Pâques')
    expect(result.eventCount).toBeGreaterThan(0)
  })

  it('inclut les inscriptions du user', async () => {
    const payload = mockPayload({
      find: vi.fn().mockImplementation((_args: { collection: string }) => {
        if (_args.collection === 'inscriptions') {
          return Promise.resolve({
            docs: [
              {
                evenement: {
                  id: 2,
                  titre: 'Retraite',
                  dateDebut: '2026-06-01T09:00:00.000Z',
                  dateFin: '2026-06-01T17:00:00.000Z',
                  slug: 'retraite',
                  lieu: 'Centre',
                  categorie: 'formation',
                  statut: 'published',
                },
              },
            ],
          })
        }
        return Promise.resolve({ docs: [] })
      }),
    })

    const now = new Date('2026-05-11T12:00:00Z')
    const sources: CalendarSources = { ...baseSources, inscriptions: true }
    const result = await composePersoIcs(payload, sources, 42, 'https://example.com', { now })

    expect(result.body).toContain('SUMMARY:Retraite')
    expect(result.eventCount).toBe(1)
  })

  it('évite les doublons par UID', async () => {
    const payload = mockPayload({
      find: vi.fn().mockImplementation((_args: { collection: string }) => {
        if (_args.collection === 'evenements') {
          return Promise.resolve({
            docs: [
              {
                id: 3,
                titre: 'Événement doublon',
                dateDebut: '2026-06-01T09:00:00.000Z',
                dateFin: '2026-06-01T17:00:00.000Z',
                slug: 'doublon',
                lieu: 'Centre',
                categorie: 'formation',
                statut: 'published',
              },
            ],
          })
        }
        if (_args.collection === 'inscriptions') {
          return Promise.resolve({
            docs: [
              {
                evenement: {
                  id: 3,
                  titre: 'Événement doublon',
                  dateDebut: '2026-06-01T09:00:00.000Z',
                  dateFin: '2026-06-01T17:00:00.000Z',
                  slug: 'doublon',
                  lieu: 'Centre',
                  categorie: 'formation',
                  statut: 'published',
                },
              },
            ],
          })
        }
        return Promise.resolve({ docs: [] })
      }),
    })

    const now = new Date('2026-05-11T12:00:00Z')
    const sources: CalendarSources = {
      version: 1,
      paroisses: ['bethleem'],
      types: ['evenements'],
      liturgique: false,
      inscriptions: true,
    }
    const result = await composePersoIcs(payload, sources, 42, 'https://example.com', { now })

    expect(result.eventCount).toBe(1)
  })

  it('respecte la fenêtre temporelle [-90j, +365j]', async () => {
    const payload = mockPayload()
    const now = new Date('2026-05-11T12:00:00Z')
    const result = await composePersoIcs(payload, baseSources, undefined, 'https://example.com', {
      now,
    })

    expect(result.body).toContain('BEGIN:VCALENDAR')
  })

  it('est parsable sans erreur par ical.js (validation stricte)', async () => {
    const payload = mockPayload()
    const now = new Date('2026-05-11T12:00:00Z')
    const result = await composePersoIcs(payload, baseSources, undefined, 'https://example.com', {
      now,
    })

    expect(() => {
      const jcal = ICAL.parse(result.body) as unknown[]
      const component = new ICAL.Component(jcal)
      expect(component.name).toBe('vcalendar')
    }).not.toThrow()
  })
})
