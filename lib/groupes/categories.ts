export const VALID_CATEGORIES_GROUPES = [
  'chorale',
  'catechese',
  'scouts',
  'eap',
  'equipes-notre-dame',
  'saint-vincent',
  'jeunes',
  'seniors',
  'service',
  'liturgie',
  'autre',
] as const

export type CategorieGroupeValue = (typeof VALID_CATEGORIES_GROUPES)[number]
