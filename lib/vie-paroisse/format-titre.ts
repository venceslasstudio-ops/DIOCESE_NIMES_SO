import type { VieParoisse } from '../../payload-types'
import { getNomAffiche } from './nom-affiche'

type TitreInput = Pick<
  VieParoisse,
  'type' | 'nomPrincipal' | 'nomSecondaire' | 'consentementPublication'
>

export function formatTitreVieParoisse(item: TitreInput): string {
  const consenti = item.consentementPublication ?? false
  const nom = getNomAffiche(item.nomPrincipal, consenti)
  switch (item.type) {
    case 'deces':
      return `Nous prions pour ${nom}`
    case 'mariage': {
      const nom2 = item.nomSecondaire
        ? getNomAffiche(item.nomSecondaire, consenti)
        : 'leur famille'
      return `Félicitations à ${nom} et ${nom2}`
    }
    case 'bapteme':
      return `Bienvenue à ${nom}`
    default: {
      // Garde exhaustive : ne devrait jamais arriver si les types Payload sont à jour
      const _exhaustive: never = item.type
      void _exhaustive
      return `Événement pour ${nom}`
    }
  }
}
