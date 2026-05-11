/**
 * Types du catalogue d'avatars saints.
 * Catalogue statique éditorial — gel à la compilation.
 */

export type SaintCategorie =
  | 'vierge-marie'
  | 'apotre'
  | 'martyr'
  | 'religieux-religieuse'
  | 'pretre-eveque-pape'
  | 'epoux-laic'
  | 'jeune'
  | 'missionnaire'
  | 'mystique-docteur'
  | 'paroissial-local'

export type ParoisseSlug =
  | 'bethleem'
  | 'notre-dame-des-enfants'
  | 'caissargues'
  | 'saint-pierre'
  | 'saint-cesaire'

export type Licence = 'CC0' | 'PD' | 'CC-BY-SA-4.0' | 'CC-BY-4.0'

export interface SaintAvatar {
  slug: string
  nom: string
  nomCourt: string
  categorie: SaintCategorie
  genre: 'F' | 'M'
  siecle: number
  feteJour: number
  feteMois: number
  patronDe: string[]
  patronneParoisse: ParoisseSlug[]
  imageSrc: string
  imageSrc2x?: string
  source: { url: string; licence: Licence }
  altText: string
  descriptionCourte: string
  motsCles: string[]
}
