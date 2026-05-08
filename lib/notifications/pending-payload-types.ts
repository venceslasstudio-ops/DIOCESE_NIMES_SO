/**
 * Types forward-compatibles pour les collections Annonces et VieParoisse.
 * Ces types seront remplacés par les imports depuis payload-types.ts
 * dès que les stories 2.2 (Annonces) et 2.10 (VieParoisse) seront implémentées
 * et que `pnpm payload:generate:types` aura été exécuté.
 *
 * NE PAS modifier ces interfaces sans mettre à jour Epic 5 en conséquence.
 */

import type { Paroisse, Utilisateur } from '@/payload-types'

// TODO story 2.2: remplacer par `export type { Annonce } from '@/payload-types'`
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

// TODO story 2.10: remplacer par `export type { VieParoisse } from '@/payload-types'`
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
