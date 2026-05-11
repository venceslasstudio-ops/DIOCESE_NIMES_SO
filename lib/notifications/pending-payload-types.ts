/**
 * Types fixtures *loose* pour les tests dispatcher/hooks notifications.
 *
 * Les vrais types `Annonce` et `VieParoisse` (générés depuis Payload) vivent
 * dans `payload-types.ts` et sont stricts (contenu Lexical obligatoire,
 * dateEvenement non-null, etc.). Ces fixtures relâchent les contraintes pour
 * permettre la construction de mocks compacts dans les tests unitaires de
 * hooks. Ne pas utiliser en code de production — importer depuis
 * `@/payload-types` à la place.
 */

import type { Paroisse, Utilisateur } from '@/payload-types'

export interface Annonce {
  id: number
  titre: string
  slug?: string | null
  contenu?: Record<string, unknown> | null
  extrait?: string | null
  /** Relationship : peut être un id (number) ou l'objet résolu */
  paroisse: number | Paroisse
  categorie?: ('annonce' | 'evenement' | 'besoin' | 'offre' | 'urgence') | null
  statut?: ('draft' | 'review' | 'published' | 'archived') | null
  /** Relationship : peut être un id (number) ou l'objet résolu */
  auteur?: number | Utilisateur | null
  lienExterne?: string | null
  dateExpiration?: string | null
  publishedAt?: string | null
  commentaireModeration?: string | null
  updatedAt: string
  createdAt: string
}

export interface VieParoisse {
  id: number
  type: 'deces' | 'mariage' | 'bapteme'
  nomPrincipal: string
  nomSecondaire?: string | null
  /** Relationship : peut être un id (number) ou l'objet résolu */
  paroisse: number | Paroisse
  statut?: ('draft' | 'published') | null
  slug?: string | null
  dateEvenement?: string | null
  consentementPublication?: boolean | null
  consentementPhoto?: boolean | null
  updatedAt: string
  createdAt: string
}
