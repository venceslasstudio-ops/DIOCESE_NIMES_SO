import { describe, it, expect } from 'vitest'

import { DEMARCHES } from '../../lib/demarches/catalog'

const SLUGS = DEMARCHES.map((d) => d.slug)

// Ces tests vérifient les invariants statiques du catalogue qui conditionnent
// le rendu des pages détail. Ils ne font pas de vrai HTTP (pas de serveur
// démarré) — c'est un test "data / static contract".

describe('demarches detail page static contract', () => {
  it('toutes les démarches ont un slug unique', () => {
    const slugs = DEMARCHES.map((d) => d.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it('le catalogue contient exactement 8 démarches', () => {
    expect(DEMARCHES).toHaveLength(8)
  })

  it('chaque démarche a au moins un parcours non vide', () => {
    for (const d of DEMARCHES) {
      expect(d.parcours.length).toBeGreaterThan(0)
      for (const p of d.parcours) {
        expect(p.etape.length).toBeGreaterThan(0)
        expect(p.description.length).toBeGreaterThan(0)
      }
    }
  })

  it('obsèques a urgence=urgent et quiContacter=urgence-obseques', () => {
    const obseques = DEMARCHES.find((d) => d.slug === 'obseques')
    expect(obseques).toBeDefined()
    expect(obseques!.urgence).toBe('urgent')
    expect(obseques!.quiContacter).toBe('urgence-obseques')
  })

  it('toutes les slugs sont en kebab-case', () => {
    const kebabRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
    for (const d of DEMARCHES) {
      expect(d.slug).toMatch(kebabRegex)
    }
  })

  it('le mapping related ne pointe jamais vers soi-même', async () => {
    const { RELATED_MAP } = await import('../../lib/demarches/related-demarches')
    for (const [slug, related] of Object.entries(RELATED_MAP)) {
      expect(related).not.toContain(slug)
    }
  })

  it('getRelatedDemarches renvoie des slugs valides du catalogue', async () => {
    const { getRelatedDemarches } = await import('../../lib/demarches/related-demarches')
    for (const d of DEMARCHES) {
      const related = getRelatedDemarches(d.slug)
      for (const r of related) {
        expect(SLUGS).toContain(r.slug)
      }
    }
  })
})
