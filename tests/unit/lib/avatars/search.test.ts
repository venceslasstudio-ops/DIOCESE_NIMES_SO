import { describe, it, expect } from 'vitest'
import { searchSaints } from '@/lib/avatars/search'
import { SAINTS_CATALOG } from '@/lib/avatars/saints-catalog'

describe('searchSaints', () => {
  it('returns all saints for empty query', () => {
    const results = searchSaints('', SAINTS_CATALOG)
    expect(results.length).toBe(SAINTS_CATALOG.length)
  })

  it('returns all saints for whitespace-only query', () => {
    const results = searchSaints('   ', SAINTS_CATALOG)
    expect(results.length).toBe(SAINTS_CATALOG.length)
  })

  it('finds saint by exact nom', () => {
    const results = searchSaints('Thérèse', SAINTS_CATALOG)
    expect(results.some((s) => s.slug === 'sainte-therese-de-lisieux')).toBe(true)
  })

  it('finds saint by nomCourt', () => {
    const results = searchSaints('Therese', SAINTS_CATALOG)
    expect(results.some((s) => s.slug === 'sainte-therese-de-lisieux')).toBe(true)
  })

  it('finds saint by motCle', () => {
    const results = searchSaints('carmel', SAINTS_CATALOG)
    expect(results.some((s) => s.slug === 'sainte-therese-de-lisieux')).toBe(true)
  })

  it('is case-insensitive', () => {
    const lower = searchSaints('therese', SAINTS_CATALOG)
    const upper = searchSaints('THERESE', SAINTS_CATALOG)
    expect(lower.map((s) => s.slug)).toEqual(upper.map((s) => s.slug))
  })

  it('is accent-insensitive', () => {
    const withAccent = searchSaints('Thérèse', SAINTS_CATALOG)
    const withoutAccent = searchSaints('Therese', SAINTS_CATALOG)
    expect(withAccent.map((s) => s.slug)).toEqual(withoutAccent.map((s) => s.slug))
  })

  it('returns empty array for unknown query', () => {
    const results = searchSaints('xyzunknown', SAINTS_CATALOG)
    expect(results.length).toBe(0)
  })

  it('matches multiple tokens', () => {
    const results = searchSaints('jean paul', SAINTS_CATALOG)
    expect(results.some((s) => s.slug === 'saint-jean-paul-ii')).toBe(true)
  })
})
