export type ParishSlug = 'bethleem' | 'nde' | 'caissargues' | 'stpierre' | 'stcesaire'

export type Parish = {
  slug: ParishSlug
  nom: string
  nomCourt: string
  couleur: string
}

export const PARISHES: Record<ParishSlug, Parish> = {
  bethleem: {
    slug: 'bethleem',
    nom: 'Bethléem',
    nomCourt: 'Bethléem',
    couleur: 'var(--p-bethleem)',
  },
  nde: {
    slug: 'nde',
    nom: 'Notre-Dame des Enfants',
    nomCourt: 'NDE',
    couleur: 'var(--p-nde)',
  },
  caissargues: {
    slug: 'caissargues',
    nom: 'Caissargues',
    nomCourt: 'Caissargues',
    couleur: 'var(--p-caissargues)',
  },
  stpierre: {
    slug: 'stpierre',
    nom: 'Saint-Pierre',
    nomCourt: 'St-Pierre',
    couleur: 'var(--p-stpierre)',
  },
  stcesaire: {
    slug: 'stcesaire',
    nom: 'Saint-Césaire',
    nomCourt: 'St-Césaire',
    couleur: 'var(--p-stcesaire)',
  },
}

export const PARISH_LIST: Parish[] = [
  PARISHES.bethleem,
  PARISHES.nde,
  PARISHES.caissargues,
  PARISHES.stpierre,
  PARISHES.stcesaire,
]
