import { describe, it, expect } from 'vitest'
import { buildEvent, buildEventSeries } from '../../../../../lib/seo/schema/build-event'

describe('buildEvent', () => {
  it('produit un Event minimal', () => {
    const out = buildEvent({ name: 'Messe', startDate: '2026-05-15T18:30:00+02:00' })
    expect(out['@type']).toBe('Event')
    expect(out.eventStatus).toBe('https://schema.org/EventScheduled')
    expect(out.eventAttendanceMode).toBe('https://schema.org/OfflineEventAttendanceMode')
  })

  it('inclut endDate, location et offers', () => {
    const out = buildEvent({
      name: 'Messe',
      startDate: '2026-05-15T18:30:00+02:00',
      endDate: '2026-05-15T19:30:00+02:00',
      location: { name: 'Église Test' },
      offersUrl: 'https://example.com/event',
      isAccessibleForFree: true,
    })
    expect(out.endDate).toBe('2026-05-15T19:30:00+02:00')
    expect(out.location).toBeDefined()
    expect(out.offers).toBeDefined()
    expect(out.isAccessibleForFree).toBe(true)
  })

  it('gère EventCancelled', () => {
    const out = buildEvent({
      name: 'Messe',
      startDate: '2026-05-15T18:30:00+02:00',
      eventStatus: 'EventCancelled',
      previousStartDate: '2026-05-08T18:30:00+02:00',
    })
    expect(out.eventStatus).toBe('https://schema.org/EventCancelled')
    expect(out.previousStartDate).toBe('2026-05-08T18:30:00+02:00')
  })
})

describe('buildEventSeries', () => {
  it('produit EventSeries avec subEvent', () => {
    const out = buildEventSeries({
      name: 'Catéchisme',
      subEvents: [
        { name: 'S1', startDate: '2026-05-15T18:30:00+02:00' },
        { name: 'S2', startDate: '2026-05-22T18:30:00+02:00' },
      ],
    })
    expect(out['@type']).toBe('EventSeries')
    expect(out.subEvent).toHaveLength(2)
  })
})
