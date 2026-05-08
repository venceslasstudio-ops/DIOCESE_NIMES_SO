import type { Paroisse } from '@/payload-types'

const makeParoisse = (overrides: Partial<Paroisse>): Paroisse => ({
  id: 1,
  slug: 'bethleem',
  nom: 'Bethléem',
  ordreAffichage: 1,
  couleur: '#2D6A4F',
  updatedAt: '2024-01-01T00:00:00.000Z',
  createdAt: '2024-01-01T00:00:00.000Z',
  ...overrides,
})

export const fixtureParoisses: Paroisse[] = [
  makeParoisse({ id: 1, slug: 'bethleem', nom: 'Bethléem', ordreAffichage: 1 }),
  makeParoisse({
    id: 2,
    slug: 'notre-dame-des-enfants',
    nom: 'Notre-Dame des Enfants',
    ordreAffichage: 2,
  }),
  makeParoisse({ id: 3, slug: 'caissargues', nom: 'Caissargues', ordreAffichage: 3 }),
  makeParoisse({ id: 4, slug: 'saint-pierre', nom: 'Saint-Pierre', ordreAffichage: 4 }),
  makeParoisse({ id: 5, slug: 'saint-cesaire', nom: 'Saint-Césaire', ordreAffichage: 5 }),
]

function getFixtureParoisse(index: number): Paroisse {
  const p = fixtureParoisses[index]
  if (p === undefined) throw new Error(`Paroisse at index ${String(index)} not found`)
  return p
}

export const fixtureBethleem = getFixtureParoisse(0)
export const fixtureNDE = getFixtureParoisse(1)
export const fixtureCaissargues = getFixtureParoisse(2)
export const fixtureSaintPierre = getFixtureParoisse(3)
export const fixtureSaintCesaire = getFixtureParoisse(4)
