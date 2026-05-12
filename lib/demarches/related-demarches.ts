import { DEMARCHES } from './catalog'
import type { Demarche } from './schema'

export const RELATED_MAP: Record<string, string[]> = {
  bapteme: ['premiere-communion', 'confirmation', 'premiere-fois'],
  'premiere-communion': ['profession-de-foi', 'confirmation'],
  'profession-de-foi': ['confirmation'],
  confirmation: ['mariage'],
  confession: ['premiere-fois'],
  mariage: ['bapteme'],
  obseques: ['confession', 'premiere-fois'],
  'premiere-fois': ['bapteme', 'confession', 'confirmation'],
}

/**
 * Renvoie 2-3 démarches connexes pour un slug donné,
 * excluant le slug lui-même (défense en profondeur).
 */
export function getRelatedDemarches(slug: string): Demarche[] {
  const relatedSlugs = RELATED_MAP[slug] ?? []
  const result: Demarche[] = []
  for (const s of relatedSlugs) {
    if (s === slug) continue
    const d = DEMARCHES.find((dem) => dem.slug === s)
    if (d) result.push(d)
  }
  return result.slice(0, 3)
}
