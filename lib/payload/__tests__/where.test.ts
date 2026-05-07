// Tests unitaires pour where helpers — activés story 1.15.
// @ts-nocheck
import { describe, it, expect } from 'vitest'

describe.skip('byParoisse', () => {
  it('retourne un filtre dot-notation paroisses.slug', () => {})
  it('utilise { in: [slug] }', () => {})
})

describe.skip('byParoisses', () => {
  it('retourne undefined pour un tableau vide', () => {})
  it('retourne { in: slugs } pour plusieurs slugs', () => {})
})

describe.skip('and', () => {
  it('retourne undefined si toutes les clauses sont undefined', () => {})
  it('combine les clauses avec { and: [...] }', () => {})
})
