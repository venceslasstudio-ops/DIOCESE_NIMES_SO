import { describe, it, expect } from 'vitest'
import {
  byParoisse,
  byParoisses,
  and,
  notArchived,
  published,
  byAuteur,
  byCategorie,
} from '../where'

describe('byParoisse', () => {
  it('retourne un filtre dot-notation paroisses.slug', () => {
    const result = byParoisse('bethleem')
    expect(result).toHaveProperty('paroisses.slug')
  })

  it('utilise { in: [slug] }', () => {
    const result = byParoisse('bethleem')
    expect(result['paroisses.slug']).toEqual({ in: ['bethleem'] })
  })

  it('wraps correctement un slug avec tiret', () => {
    const result = byParoisse('notre-dame-des-enfants')
    expect(result['paroisses.slug']).toEqual({ in: ['notre-dame-des-enfants'] })
  })
})

describe('byParoisses', () => {
  it('retourne undefined pour un tableau vide', () => {
    expect(byParoisses([])).toBeUndefined()
  })

  it('retourne { in: slugs } pour plusieurs slugs', () => {
    const result = byParoisses(['bethleem', 'caissargues'])
    expect(result).toEqual({ 'paroisses.slug': { in: ['bethleem', 'caissargues'] } })
  })

  it('retourne { in: [slug] } pour un seul slug', () => {
    const result = byParoisses(['saint-pierre'])
    expect(result).toEqual({ 'paroisses.slug': { in: ['saint-pierre'] } })
  })
})

describe('and', () => {
  it('retourne undefined si toutes les clauses sont undefined', () => {
    expect(and(undefined, undefined)).toBeUndefined()
  })

  it('retourne undefined si aucune clause non-undefined', () => {
    expect(and()).toBeUndefined()
  })

  it('combine les clauses valides avec { and: [...] }', () => {
    const c1 = { archived: { not_equals: true } }
    const c2 = { _status: { equals: 'published' } }
    expect(and(c1, c2)).toEqual({ and: [c1, c2] })
  })

  it('filtre les undefined et ne garde que les clauses définies', () => {
    const clause = { archived: { not_equals: true } }
    expect(and(undefined, clause, undefined)).toEqual({ and: [clause] })
  })

  it('retourne la clause seule si une seule est définie', () => {
    const clause = notArchived()
    expect(and(clause)).toEqual({ and: [clause] })
  })
})

describe('notArchived', () => {
  it('retourne le filtre archived: { not_equals: true }', () => {
    expect(notArchived()).toEqual({ archived: { not_equals: true } })
  })
})

describe('published', () => {
  it('retourne le filtre _status: { equals: published }', () => {
    expect(published()).toEqual({ _status: { equals: 'published' } })
  })
})

describe('byAuteur', () => {
  it('retourne un filtre par id numérique', () => {
    expect(byAuteur(42)).toEqual({ auteur: { equals: 42 } })
  })

  it('retourne un filtre par id string', () => {
    expect(byAuteur('abc123')).toEqual({ auteur: { equals: 'abc123' } })
  })
})

describe('byCategorie', () => {
  it('retourne le filtre par categorie', () => {
    expect(byCategorie('evenement')).toEqual({ categorie: { equals: 'evenement' } })
  })
})
