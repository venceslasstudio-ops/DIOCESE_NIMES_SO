import { describe, it, expect } from 'vitest'

import {
  getAnnoncePriority,
  getHomeliePriority,
  getEvenementPriority,
  STATIC_PAGES,
} from '@/lib/sitemap/config'

describe('sitemap config', () => {
  describe('getAnnoncePriority', () => {
    it('retourne 0.8 pour une annonce recente (< 30 j)', () => {
      const date = new Date()
      date.setDate(date.getDate() - 5)
      expect(getAnnoncePriority(date.toISOString())).toBe(0.8)
    })

    it('retourne 0.5 pour une annonce ancienne', () => {
      const date = new Date()
      date.setDate(date.getDate() - 60)
      expect(getAnnoncePriority(date.toISOString())).toBe(0.5)
    })

    it('retourne 0.5 sans publishedAt', () => {
      expect(getAnnoncePriority(null)).toBe(0.5)
      expect(getAnnoncePriority(undefined)).toBe(0.5)
    })
  })

  describe('getHomeliePriority', () => {
    it('retourne 0.7 pour une homelie recente', () => {
      const date = new Date()
      date.setDate(date.getDate() - 10)
      expect(getHomeliePriority(date.toISOString())).toBe(0.7)
    })

    it('retourne 0.4 pour une homelie ancienne', () => {
      const date = new Date()
      date.setDate(date.getDate() - 60)
      expect(getHomeliePriority(date.toISOString())).toBe(0.4)
    })
  })

  describe('getEvenementPriority', () => {
    it('retourne 0.7 pour un evenement futur', () => {
      const date = new Date()
      date.setDate(date.getDate() + 5)
      expect(getEvenementPriority(date.toISOString())).toBe(0.7)
    })

    it('retourne 0.3 pour un evenement passe', () => {
      const date = new Date()
      date.setDate(date.getDate() - 5)
      expect(getEvenementPriority(date.toISOString())).toBe(0.3)
    })
  })

  it('STATIC_PAGES contient la home en priorite 1.0', () => {
    expect(STATIC_PAGES['/']).toEqual({ changefreq: 'daily', priority: 1.0 })
  })
})
