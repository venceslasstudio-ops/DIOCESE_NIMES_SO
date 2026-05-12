import { describe, it, expect } from 'vitest'
import { generateCalendarToken, maskToken, isValidTokenFormat } from '@/lib/calendar/token-gen'

describe('token-gen', () => {
  describe('generateCalendarToken', () => {
    it('produit 32 caractères url-safe', () => {
      const token = generateCalendarToken()
      expect(token).toHaveLength(32)
      expect(isValidTokenFormat(token)).toBe(true)
    })

    it('ne répète pas deux tokens consécutifs', () => {
      const a = generateCalendarToken()
      const b = generateCalendarToken()
      expect(a).not.toBe(b)
    })

    it('nutilise que les caractères base64url', () => {
      const token = generateCalendarToken()
      expect(token).toMatch(/^[A-Za-z0-9_-]+$/)
    })
  })

  describe('maskToken', () => {
    it('masque tout sauf les 4 premiers caractères', () => {
      expect(maskToken('abcdef123456')).toBe('abcd...')
    })

    it('retourne **** pour un token court', () => {
      expect(maskToken('ab')).toBe('****')
    })
  })

  describe('isValidTokenFormat', () => {
    it('accepte un token 32 caractères valide', () => {
      expect(isValidTokenFormat('a'.repeat(32))).toBe(true)
    })

    it('refuse un token trop court', () => {
      expect(isValidTokenFormat('a'.repeat(31))).toBe(false)
    })

    it('refuse un token avec caractères spéciaux', () => {
      expect(isValidTokenFormat('a'.repeat(31) + '+')).toBe(false)
    })
  })
})
