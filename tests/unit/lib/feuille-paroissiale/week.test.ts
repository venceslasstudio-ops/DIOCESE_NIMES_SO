import { describe, it, expect } from 'vitest'
import { getWeekStartParis, getWeekIsoLabel, getWeekRange } from '@/lib/feuille-paroissiale/week'

describe('week.ts helpers', () => {
  describe('getWeekStartParis', () => {
    it('returns Monday 00:00 UTC for a Wednesday', () => {
      // 2024-01-10 is a Wednesday
      const wed = new Date('2024-01-10T12:00:00Z')
      const mon = getWeekStartParis(wed)
      expect(mon.getUTCDay()).toBe(1) // Monday
      expect(mon.getUTCHours()).toBe(0)
      expect(mon.getUTCMinutes()).toBe(0)
      expect(mon.getUTCSeconds()).toBe(0)
      expect(mon.getUTCMilliseconds()).toBe(0)
    })

    it('returns same day for a Monday', () => {
      const mon = new Date('2024-01-08T15:30:00Z')
      const result = getWeekStartParis(mon)
      expect(result.getUTCDate()).toBe(8)
      expect(result.getUTCHours()).toBe(0)
    })

    it('returns previous Monday for a Sunday', () => {
      // 2024-01-14 is a Sunday
      const sun = new Date('2024-01-14T12:00:00Z')
      const mon = getWeekStartParis(sun)
      expect(mon.getUTCDate()).toBe(8)
    })

    it('handles DST transition (Europe/Paris late March)', () => {
      // 2024-03-31 02:00 → 03:00 (DST)
      const beforeDst = new Date('2024-03-30T12:00:00Z')
      const mon = getWeekStartParis(beforeDst)
      // Should be Monday 2024-03-25
      expect(mon.getUTCDate()).toBe(25)
      expect(mon.getUTCMonth()).toBe(2) // March = 2
    })

    it('handles DST transition (Europe/Paris late October)', () => {
      // 2024-10-27 03:00 → 02:00 (end DST)
      const afterDst = new Date('2024-10-28T12:00:00Z')
      const mon = getWeekStartParis(afterDst)
      expect(mon.getUTCDate()).toBe(28)
      expect(mon.getUTCMonth()).toBe(9) // October = 9
    })
  })

  describe('getWeekIsoLabel', () => {
    it('returns ISO week label for known dates', () => {
      // 2024-01-08 is Monday of ISO week 2 (2024-W02)
      expect(getWeekIsoLabel(new Date('2024-01-08T00:00:00Z'))).toBe('2024-W02')
    })

    it('handles year boundary', () => {
      // 2023-12-31 is Sunday → belongs to ISO week 52 of 2023 or W01 of 2024?
      const label = getWeekIsoLabel(new Date('2023-12-31T00:00:00Z'))
      // 2023-12-31 is Sunday of week starting 2023-12-25 (Monday)
      // ISO: 2023-12-25 is Monday of week 52 of 2023
      expect(label).toBe('2023-W52')
    })
  })

  describe('getWeekRange', () => {
    it('returns correct start, end and label', () => {
      const wed = new Date('2024-01-10T12:00:00Z')
      const { start, end, isoLabel } = getWeekRange(wed)
      expect(start.getUTCDate()).toBe(8)
      expect(end.getUTCDate()).toBe(14)
      expect(end.getUTCHours()).toBe(23)
      expect(end.getUTCMinutes()).toBe(59)
      expect(isoLabel).toBe('2024-W02')
    })
  })
})
