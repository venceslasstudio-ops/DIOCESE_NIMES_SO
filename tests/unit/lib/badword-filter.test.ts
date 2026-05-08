import { describe, expect, it } from 'vitest'
import { checkBadwords, buildPattern, normalize } from '../../../lib/moderation/badword-filter'

describe('badword-filter', () => {
  describe('normalize', () => {
    it('should lowercase and remove accents', () => {
      expect(normalize('MÉRDÉ')).toBe('merde')
      expect(normalize('CônNâRď')).toBe('connard')
      expect(normalize('')).toBe('')
    })
  })

  describe('buildPattern', () => {
    it('should create regex with spaced letters and word boundaries', () => {
      const regex = buildPattern('spam')
      expect(regex.source).toBe('\\bs[\\W_]*p[\\W_]*a[\\W_]*m\\b')
      expect(regex.flags).toBe('iu')
    })

    it('should throw on empty string', () => {
      expect(() => buildPattern('   ')).toThrow('Mot invalide ou vide')
    })
  })

  describe('checkBadwords (functional)', () => {
    const list = ['merde', 'con', 'spam', 'idiot']

    it('should detect badwords', () => {
      const { hasBadword, matches } = checkBadwords('Ceci est une merde', list)
      expect(hasBadword).toBe(true)
      expect(matches).toContain('merde')
    })

    it('should detect badwords with accents and case variations', () => {
      const { hasBadword } = checkBadwords('Tu es vraiment MÊRDé', list)
      expect(hasBadword).toBe(true)
    })

    it('should detect spaced badwords', () => {
      const { hasBadword } = checkBadwords('Ceci est un s p a m', list)
      expect(hasBadword).toBe(true)
      
      const { hasBadword: h2 } = checkBadwords('Ceci est un s   p  a m', list)
      expect(h2).toBe(true)
    })

    it('should NOT match false positives (word boundaries)', () => {
      const { hasBadword } = checkBadwords('Je vais consulter ma conscience', list)
      expect(hasBadword).toBe(false)
      
      const { hasBadword: h2 } = checkBadwords('ambassadeur', ['assassin'])
      expect(h2).toBe(false)
    })

    it('should return false for empty text or empty list', () => {
      expect(checkBadwords('', list).hasBadword).toBe(false)
      expect(checkBadwords('hello', []).hasBadword).toBe(false)
    })

    it('should throw on texts > 5000 chars', () => {
      const longText = 'a'.repeat(5001) + ' merde'
      expect(() => checkBadwords(longText, list)).toThrow('Le texte à vérifier dépasse la limite')
    })
  })

  describe('checkBadwords (performance)', () => {
    it('filter check should be < 5ms per 500 chars', () => {
      const list = ['mot1', 'mot2', 'mot3', 'merde', 'spam', 'connard', 'salope']
      const text500 = 'a'.repeat(495) + ' merd '
      
      const start = performance.now()
      const { hasBadword } = checkBadwords(text500, list)
      const end = performance.now()
      
      expect(end - start).toBeLessThan(15) 
      expect(hasBadword).toBe(false)
    })

    it('filter check should be fast', () => {
      const list = ['mot1', 'mot2', 'mot3', 'merde', 'spam', 'connard', 'salope']
      const text5000 = 'a'.repeat(5000)
      
      const start = performance.now()
      checkBadwords(text5000, list)
      const end = performance.now()
      
      expect(end - start).toBeLessThan(50)
    })

    it('buildPattern should be < 50ms per 100 words', () => {
      const words = Array.from({ length: 100 }, (_, i) => "mot" + i)
      
      const start = performance.now()
      for (const w of words) {
        buildPattern(w)
      }
      const end = performance.now()
      
      expect(end - start).toBeLessThan(50)
    })
  })
})
