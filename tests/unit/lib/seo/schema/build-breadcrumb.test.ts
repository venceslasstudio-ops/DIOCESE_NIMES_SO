import { describe, it, expect } from 'vitest'
import { buildBreadcrumb } from '../../../../../lib/seo/schema/build-breadcrumb'

describe('buildBreadcrumb', () => {
  it('produit une BreadcrumbList avec positions 1-indexées', () => {
    const out = buildBreadcrumb([
      { name: 'Accueil', item: 'https://example.com/' },
      { name: 'Annonces', item: 'https://example.com/annonces' },
    ])
    expect(out['@type']).toBe('BreadcrumbList')
    expect(out.itemListElement).toHaveLength(2)
    expect(out.itemListElement[0]).toMatchObject({ position: 1, name: 'Accueil' })
    expect(out.itemListElement[1]).toMatchObject({ position: 2, name: 'Annonces' })
  })
})
