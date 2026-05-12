import { describe, it, expect } from 'vitest'
import {
  getParisWeekday,
  getParisOffsetMinutes,
  getParisComponents,
  makeParisDate,
} from '../../../../lib/horaires/paris-time'

describe('paris-time', () => {
  describe('getParisWeekday', () => {
    it('retourne lundi=1 pour un lundi connu', () => {
      // 2026-05-11 est un lundi
      const d = new Date('2026-05-11T12:00:00Z')
      expect(getParisWeekday(d)).toBe(1)
    })

    it('retourne dimanche=0 pour un dimanche connu', () => {
      // 2026-05-10 est un dimanche
      const d = new Date('2026-05-10T12:00:00Z')
      expect(getParisWeekday(d)).toBe(0)
    })

    it('retourne samedi=6 pour un samedi connu', () => {
      // 2026-05-09 est un samedi
      const d = new Date('2026-05-09T12:00:00Z')
      expect(getParisWeekday(d)).toBe(6)
    })
  })

  describe('getParisOffsetMinutes', () => {
    it("retourne +120 en heure d'été (mai)", () => {
      const d = new Date('2026-05-15T12:00:00Z')
      expect(getParisOffsetMinutes(d)).toBe(120)
    })

    it("retourne +60 en heure d'hiver (janvier)", () => {
      const d = new Date('2026-01-15T12:00:00Z')
      expect(getParisOffsetMinutes(d)).toBe(60)
    })
  })

  describe('getParisComponents', () => {
    it('extrait les composantes correctes en été', () => {
      const d = new Date('2026-05-15T10:00:00Z') // 12:00 Paris été
      const c = getParisComponents(d)
      expect(c.year).toBe(2026)
      expect(c.month).toBe(5)
      expect(c.day).toBe(15)
      expect(c.hour).toBe(12)
      expect(c.minute).toBe(0)
    })
  })

  describe('makeParisDate', () => {
    it('construit une date UTC correspondant à 18:30 Paris été', () => {
      const d = makeParisDate(2026, 5, 15, 18, 30)
      const c = getParisComponents(d)
      expect(c.year).toBe(2026)
      expect(c.month).toBe(5)
      expect(c.day).toBe(15)
      expect(c.hour).toBe(18)
      expect(c.minute).toBe(30)
      // En été Paris = UTC+2 → 16:30 UTC
      expect(d.getUTCHours()).toBe(16)
    })

    it('construit une date UTC correspondant à 18:30 Paris hiver', () => {
      const d = makeParisDate(2026, 1, 15, 18, 30)
      const c = getParisComponents(d)
      expect(c.year).toBe(2026)
      expect(c.month).toBe(1)
      expect(c.day).toBe(15)
      expect(c.hour).toBe(18)
      expect(c.minute).toBe(30)
      // En hiver Paris = UTC+1 → 17:30 UTC
      expect(d.getUTCHours()).toBe(17)
    })
  })
})
