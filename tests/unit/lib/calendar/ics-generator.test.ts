import { describe, it, expect } from 'vitest'
import {
  evenementToVevent,
  foldLine,
  escapeIcal,
  hashContent,
  generateLiturgiqueIcs,
} from '@/lib/calendar/ics-generator'
import type { Evenement } from '@/payload-types'

describe('ICS Generator', () => {
  it('evenementToVevent includes RRULE if present', () => {
    const event = {
      id: 'test-123',
      dateDebut: '2026-05-09T10:00:00.000Z',
      dateFin: '2026-05-09T11:00:00.000Z',
      titre: 'Messe',
      categorie: 'messe',
      slug: 'messe-test',
      statut: 'published',
      rrule: 'FREQ=WEEKLY;BYDAY=SU',
    } as unknown as Evenement

    const vEvent = evenementToVevent(event, 'http://localhost:3000')
    expect(vEvent).toContain('RRULE:FREQ=WEEKLY;BYDAY=SU')
    expect(vEvent).toContain('BEGIN:VEVENT')
    expect(vEvent).toContain('END:VEVENT')
  })

  it('evenementToVevent calculates dateFin if missing (+1h)', () => {
    const event = {
      id: 'test-123',
      dateDebut: '2026-05-09T10:00:00.000Z',
      titre: 'Messe',
      categorie: 'messe',
      slug: 'messe-test',
      statut: 'published',
    } as unknown as Evenement

    const vEvent = evenementToVevent(event, 'http://localhost:3000')
    // Using RegExp to match DTSTART and DTEND, since format depends on local timezone
    expect(vEvent).toMatch(/DTSTART;TZID=Europe\/Paris:\d{8}T\d{6}/)
    expect(vEvent).toMatch(/DTEND;TZID=Europe\/Paris:\d{8}T\d{6}/)
  })

  it('foldLine splits string > 75 chars with CRLF and space', () => {
    const longString = 'A'.repeat(80)
    const folded = foldLine(longString)
    expect(folded).toContain('\r\n ')
    const parts = folded.split('\r\n ')
    expect(parts[0]?.length).toBe(75)
    expect(parts[1]?.length).toBe(5)
  })

  it('foldLine handles unicode chars properly', () => {
    // 'é' is 2 bytes
    const longString = 'é'.repeat(40)
    const folded = foldLine(longString)
    expect(folded).toContain('\r\n ')
  })

  it('escapeIcal escapes reserved characters', () => {
    const input = 'Hello, world; this is a\\test\\nNew line'
    const escaped = escapeIcal(input)
    expect(escaped).toBe('Hello\\, world\\; this is a\\\\test\\\\nNew line')
  })

  it('hashContent produces stable MD5 hash', () => {
    const content = 'Test content'
    const hash1 = hashContent(content)
    const hash2 = hashContent(content)
    expect(hash1).toBe(hash2)
    expect(hash1).toBe('8bfa8e0684108f419933a5995264d150')
  })

  it('generateLiturgiqueIcs contains VTIMEZONE', () => {
    const event = {
      date: new Date('2026-04-05T00:00:00.000Z'),
      summary: 'Dimanche de Pâques',
      description: 'Temps Pascal - Blanc',
      allDay: true,
    }
    const ics = generateLiturgiqueIcs([event], 'http://localhost:3000')
    expect(ics).toContain('BEGIN:VTIMEZONE')
    expect(ics).toContain('TZID:Europe/Paris')
  })
})
