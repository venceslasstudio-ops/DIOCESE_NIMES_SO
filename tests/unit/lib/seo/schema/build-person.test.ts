import { describe, it, expect } from 'vitest'
import { buildPerson } from '../../../../../lib/seo/schema/build-person'

describe('buildPerson', () => {
  it('produit un Person minimal', () => {
    const out = buildPerson({ name: 'Père Jean', url: 'https://example.com/equipe/jean' })
    expect(out['@type']).toBe('Person')
    expect(out.name).toBe('Père Jean')
    expect(out.url).toBe('https://example.com/equipe/jean')
  })

  it('inclut affiliation et image', () => {
    const out = buildPerson({
      name: 'Jean',
      url: 'https://example.com/equipe/jean',
      jobTitle: 'Curé',
      affiliation: { name: 'Paroisse Test', url: 'https://example.com' },
      image: 'https://example.com/jean.jpg',
    })
    expect(out.jobTitle).toBe('Curé')
    expect(out.affiliation).toBeDefined()
    expect(out.image).toBe('https://example.com/jean.jpg')
    expect(out.email).toBeUndefined()
    expect(out.telephone).toBeUndefined()
  })
})
