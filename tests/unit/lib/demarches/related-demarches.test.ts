import { describe, it, expect } from 'vitest'

import { getRelatedDemarches, RELATED_MAP } from '../../../../lib/demarches/related-demarches'

describe('getRelatedDemarches', () => {
  it('renvoie des démarches connexes pour bapteme', () => {
    const result = getRelatedDemarches('bapteme')
    const slugs = result.map((d) => d.slug)
    expect(slugs).toEqual(['premiere-communion', 'confirmation', 'premiere-fois'])
  })

  it('renvoie des démarches connexes pour mariage', () => {
    const result = getRelatedDemarches('mariage')
    const slugs = result.map((d) => d.slug)
    expect(slugs).toEqual(['bapteme'])
  })

  it('renvoie des démarches connexes pour obseques', () => {
    const result = getRelatedDemarches('obseques')
    const slugs = result.map((d) => d.slug)
    expect(slugs).toEqual(['confession', 'premiere-fois'])
  })

  it('ne renvoie jamais la démarche elle-même', () => {
    for (const slug of Object.keys(RELATED_MAP)) {
      const result = getRelatedDemarches(slug)
      expect(result.some((d) => d.slug === slug)).toBe(false)
    }
  })

  it('renvoie un tableau vide pour un slug inconnu', () => {
    const result = getRelatedDemarches('slug-inconnu')
    expect(result).toEqual([])
  })

  it('ne renvoie pas plus de 3 démarches', () => {
    const result = getRelatedDemarches('premiere-fois')
    expect(result.length).toBeLessThanOrEqual(3)
  })
})
