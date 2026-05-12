import { describe, it, expect } from 'vitest'

import { groupByParoisse } from '@/lib/equipe/group-by-paroisse'
import type { TeamMember } from '@/lib/equipe/get-all-team-members'

function makeMember(overrides: Partial<TeamMember> = {}): TeamMember {
  return {
    id: 1,
    nom: 'Jean Dupont',
    slug: 'jean-dupont',
    jobTitle: 'Curé',
    photoUrl: null,
    photoSaintSlug: null,
    categoriePastorale: 'pretre',
    ordreAffichage: 100,
    paroisse: null,
    paroissesAffichagePublic: null,
    ...overrides,
  }
}

describe('groupByParoisse', () => {
  it('groups by paroisse slug', () => {
    const members = [
      makeMember({ id: 1, nom: 'A', paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' } }),
      makeMember({
        id: 2,
        nom: 'B',
        paroisse: { id: 2, slug: 'saint-pierre', nom: 'Saint-Pierre' },
      }),
    ]

    const result = groupByParoisse(members, ['bethleem', 'saint-pierre'])
    expect(result.groups.bethleem).toHaveLength(1)
    expect(result.groups['saint-pierre']).toHaveLength(1)
    expect(result.transverse).toHaveLength(0)
    expect(result.order).toEqual(['bethleem', 'saint-pierre'])
  })

  it('places member in multiple groups when multiple paroissesAffichagePublic', () => {
    const members = [
      makeMember({
        id: 1,
        nom: 'A',
        paroissesAffichagePublic: [
          { id: 1, slug: 'bethleem', nom: 'Bethléem' },
          { id: 2, slug: 'saint-pierre', nom: 'Saint-Pierre' },
        ],
      }),
    ]

    const result = groupByParoisse(members, ['bethleem', 'saint-pierre'])
    expect(result.groups.bethleem).toHaveLength(1)
    expect(result.groups['saint-pierre']).toHaveLength(1)
    expect(result.groups.bethleem![0]!.id).toBe(1)
    expect(result.groups['saint-pierre']![0]!.id).toBe(1)
  })

  it('does not duplicate within same group', () => {
    const members = [
      makeMember({
        id: 1,
        nom: 'A',
        paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' },
        paroissesAffichagePublic: [{ id: 1, slug: 'bethleem', nom: 'Bethléem' }],
      }),
    ]

    const result = groupByParoisse(members, ['bethleem'])
    expect(result.groups.bethleem).toHaveLength(1)
  })

  it('puts members without paroisse into transverse bucket', () => {
    const members = [
      makeMember({ id: 1, nom: 'A', paroisse: null, paroissesAffichagePublic: null }),
      makeMember({ id: 2, nom: 'B', paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' } }),
    ]

    const result = groupByParoisse(members, ['bethleem'])
    expect(result.groups.bethleem).toHaveLength(1)
    expect(result.transverse).toHaveLength(1)
    expect(result.transverse[0]!.nom).toBe('A')
  })

  it('sorts groups by provided order then alphabetically', () => {
    const members = [
      makeMember({ id: 1, nom: 'A', paroisse: { id: 3, slug: 'zion', nom: 'Zion' } }),
      makeMember({ id: 2, nom: 'B', paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' } }),
    ]

    const result = groupByParoisse(members, ['bethleem'])
    expect(result.order).toEqual(['bethleem', 'zion'])
  })

  it('sorts within groups by ordreAffichage then nom', () => {
    const members = [
      makeMember({
        id: 1,
        nom: 'Zebra',
        ordreAffichage: 10,
        paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' },
      }),
      makeMember({
        id: 2,
        nom: 'Alpha',
        ordreAffichage: 20,
        paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' },
      }),
      makeMember({
        id: 3,
        nom: 'Beta',
        ordreAffichage: 10,
        paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' },
      }),
    ]

    const result = groupByParoisse(members, ['bethleem'])
    const group = result.groups.bethleem!
    expect(group[0]!.nom).toBe('Beta')
    expect(group[1]!.nom).toBe('Zebra')
    expect(group[2]!.nom).toBe('Alpha')
  })
})
