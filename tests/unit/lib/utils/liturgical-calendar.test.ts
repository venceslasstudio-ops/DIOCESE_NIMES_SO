import { describe, it, expect } from 'vitest'
import {
  getEasterDate,
  getLiturgicalYear,
  getLiturgicalSeasons,
  getCurrentLiturgicalSeason,
} from '@/lib/utils/liturgical-calendar'

describe('Liturgical Calendar Utils', () => {
  it('calculates Easter correctly for known years', () => {
    // 2024: March 31
    expect(getEasterDate(2024)).toEqual(new Date(2024, 2, 31))
    // 2025: April 20
    expect(getEasterDate(2025)).toEqual(new Date(2025, 3, 20))
    // 2026: April 5
    expect(getEasterDate(2026)).toEqual(new Date(2026, 3, 5))
  })

  it('determines the correct liturgical year based on Advent start', () => {
    // Advent 2024 starts on Dec 1, 2024. So Nov 30 is still 2024, Dec 1 is 2025.
    expect(getLiturgicalYear(new Date(2024, 10, 30))).toBe(2024)
    expect(getLiturgicalYear(new Date(2024, 11, 1))).toBe(2025)

    // Advent 2025 starts on Nov 30, 2025.
    expect(getLiturgicalYear(new Date(2025, 10, 29))).toBe(2025)
    expect(getLiturgicalYear(new Date(2025, 10, 30))).toBe(2026)
  })

  it('generates contiguous liturgical seasons for a year', () => {
    const seasons = getLiturgicalSeasons(2026)

    // Verify we have 6 segments: Avent, Noël, Ordinaire, Carême, Pâques, Ordinaire
    expect(seasons.length).toBe(6)
    expect(seasons[0]?.season).toBe('avent')
    expect(seasons[1]?.season).toBe('noel')
    expect(seasons[2]?.season).toBe('ordinaire')
    expect(seasons[3]?.season).toBe('careme')
    expect(seasons[4]?.season).toBe('paques')
    expect(seasons[5]?.season).toBe('ordinaire')

    // Verify contiguity
    for (let i = 0; i < seasons.length - 1; i++) {
      const currentEnd = seasons[i]?.end.getTime()
      const nextStart = seasons[i + 1]?.start.getTime()

      expect(currentEnd).toBeDefined()
      expect(nextStart).toBeDefined()

      if (currentEnd && nextStart) {
        // Difference should be exactly 24 hours (1 day)
        expect(nextStart - currentEnd).toBe(24 * 60 * 60 * 1000)
      }
    }
  })

  it('identifies the current season correctly for specific dates', () => {
    // Christmas Day 2025
    const christmas = getCurrentLiturgicalSeason(new Date(2025, 11, 25))
    expect(christmas.season).toBe('noel')

    // Ash Wednesday 2026 is Feb 18
    const ashWednesday = getCurrentLiturgicalSeason(new Date(2026, 1, 18))
    expect(ashWednesday.season).toBe('careme')

    // Easter 2026 is Apr 5
    const easter = getCurrentLiturgicalSeason(new Date(2026, 3, 5))
    expect(easter.season).toBe('paques')
  })
})
