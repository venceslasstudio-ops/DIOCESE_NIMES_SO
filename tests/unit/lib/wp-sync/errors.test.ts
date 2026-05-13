import { describe, it, expect } from 'vitest'

import {
  extractHttpStatus,
  isUnrecoverableHttpStatus,
  isValidWpPostId,
} from '../../../../lib/wp-sync/errors'

describe('wp-sync/errors', () => {
  describe('isUnrecoverableHttpStatus', () => {
    it('marque 401/403/404/410/422 comme non-récupérables', () => {
      expect(isUnrecoverableHttpStatus(400)).toBe(true)
      expect(isUnrecoverableHttpStatus(401)).toBe(true)
      expect(isUnrecoverableHttpStatus(403)).toBe(true)
      expect(isUnrecoverableHttpStatus(404)).toBe(true)
      expect(isUnrecoverableHttpStatus(410)).toBe(true)
      expect(isUnrecoverableHttpStatus(422)).toBe(true)
    })

    it('marque 5xx comme récupérables (retry OK)', () => {
      expect(isUnrecoverableHttpStatus(500)).toBe(false)
      expect(isUnrecoverableHttpStatus(502)).toBe(false)
      expect(isUnrecoverableHttpStatus(503)).toBe(false)
      expect(isUnrecoverableHttpStatus(504)).toBe(false)
    })

    it('marque 429 comme récupérable (rate-limit transient)', () => {
      expect(isUnrecoverableHttpStatus(429)).toBe(false)
    })

    it('renvoie false si status absent', () => {
      expect(isUnrecoverableHttpStatus(undefined)).toBe(false)
    })
  })

  describe('extractHttpStatus', () => {
    it('parse un message "HTTP 401"', () => {
      expect(extractHttpStatus(new Error('Request failed: HTTP 401 Unauthorized'))).toBe(401)
    })

    it('parse un message "HTTP 503"', () => {
      expect(extractHttpStatus(new Error('HTTP 503'))).toBe(503)
    })

    it('renvoie undefined si pas de code HTTP dans le message', () => {
      expect(extractHttpStatus(new Error('Network error'))).toBeUndefined()
    })

    it('gère les erreurs non-Error', () => {
      expect(extractHttpStatus('HTTP 404 not found')).toBe(404)
      expect(extractHttpStatus(null)).toBeUndefined()
    })
  })

  describe('isValidWpPostId', () => {
    it('accepte un ID numérique sous forme de string', () => {
      expect(isValidWpPostId('42')).toBe(true)
      expect(isValidWpPostId('12345')).toBe(true)
    })

    it('rejette le sentinel "noop" (corruption noop provider)', () => {
      expect(isValidWpPostId('noop')).toBe(false)
    })

    it('rejette une chaîne vide', () => {
      expect(isValidWpPostId('')).toBe(false)
    })

    it('rejette une valeur non-string', () => {
      expect(isValidWpPostId(null)).toBe(false)
      expect(isValidWpPostId(undefined)).toBe(false)
      expect(isValidWpPostId(42)).toBe(false)
    })

    it('rejette un slug textuel', () => {
      expect(isValidWpPostId('mon-post-slug')).toBe(false)
    })
  })
})
