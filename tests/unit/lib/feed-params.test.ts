import { describe, it, expect } from 'vitest'
import { encodeCursor, decodeCursor, parseFeedParams } from '@/lib/feed/params'

describe('encodeCursor / decodeCursor', () => {
  it('encode puis decode un cursor valide', () => {
    const cursor = { publishedAt: '2026-05-08T10:00:00.000Z', id: 42 }
    const encoded = encodeCursor(cursor)
    const decoded = decodeCursor(encoded)
    expect(decoded).toEqual(cursor)
  })

  it('retourne null pour un cursor base64 corrompu', () => {
    expect(decodeCursor('not-valid-base64!!')).toBeNull()
  })

  it('retourne null si publishedAt pas ISO8601', () => {
    const bad = Buffer.from(JSON.stringify({ publishedAt: 'pas-une-date', id: 1 })).toString(
      'base64url',
    )
    expect(decodeCursor(bad)).toBeNull()
  })

  it('retourne null si id est negatif', () => {
    const bad = Buffer.from(
      JSON.stringify({ publishedAt: '2026-05-08T10:00:00.000Z', id: -1 }),
    ).toString('base64url')
    expect(decodeCursor(bad)).toBeNull()
  })

  it('retourne null pour chaine vide', () => {
    expect(decodeCursor('')).toBeNull()
  })

  it('cursor encode/decode est stable (idempotent)', () => {
    const cursor = { publishedAt: '2026-01-01T00:00:00.000Z', id: 999 }
    const encoded1 = encodeCursor(cursor)
    const encoded2 = encodeCursor(cursor)
    expect(encoded1).toBe(encoded2)
  })
})

describe('parseFeedParams', () => {
  it('accepte paroisse et categorie valides', () => {
    const result = parseFeedParams({ paroisse: 'bethleem', categorie: 'annonce' })
    expect(result).toEqual({ paroisse: 'bethleem', categorie: 'annonce' })
  })

  it('accepte "toutes" comme paroisse', () => {
    const result = parseFeedParams({ paroisse: 'toutes' })
    expect(result.paroisse).toBe('toutes')
  })

  it('ignore paroisse invalide (injection)', () => {
    const result = parseFeedParams({ paroisse: '__INJECTION__' })
    expect(result.paroisse).toBeUndefined()
  })

  it('ignore categorie invalide', () => {
    const result = parseFeedParams({ categorie: 'hacking' })
    expect(result.categorie).toBeUndefined()
  })

  it('retourne undefined si aucun parametre', () => {
    const result = parseFeedParams({})
    expect(result.paroisse).toBeUndefined()
    expect(result.categorie).toBeUndefined()
  })

  it('accepte tous les slugs de paroisse valides', () => {
    const slugs = [
      'toutes',
      'bethleem',
      'notre-dame-des-enfants',
      'caissargues',
      'saint-pierre',
      'saint-cesaire',
    ]
    for (const slug of slugs) {
      const result = parseFeedParams({ paroisse: slug })
      expect(result.paroisse).toBe(slug)
    }
  })
})
