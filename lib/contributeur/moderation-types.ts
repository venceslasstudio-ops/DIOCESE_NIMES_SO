/**
 * Types partagés de l'inbox de modération (`/c/moderation`).
 * Fichier sans `server-only` : importable par les composants client
 * (types sérialisables uniquement).
 */

import type { ParishSlug } from '@/components/contributeur/primitives'

export type InboxKind = 'signalement' | 'commentaire' | 'verification' | 'intention'

export type InboxFilter = 'tous' | 'signalements' | 'commentaires' | 'verifications' | 'intentions'

export interface InboxItem {
  kind: InboxKind
  /** Identifiant natif (int Payload ou UUID Supabase), toujours string ici. */
  id: string
  /** Titre court de la carte. */
  title: string
  /** Extrait du contenu concerné (commentaire, intention, contexte). */
  excerpt: string | null
  /** Sous-ligne : auteur, signaleur… */
  meta: string | null
  /** Petit tag contextuel (motif, anonyme, filtre auto…). */
  tag: string | null
  /** Tag affiché en rouge sobre (motif de signalement). */
  tagWarn: boolean
  createdAt: string
  parish: ParishSlug | null
  /** Lien vers la page détail (signalements, vérifications). */
  href: string | null
}

export interface InboxCounts {
  total: number
  signalements: number
  commentaires: number
  verifications: number
  intentions: number
}

export interface ModerationInbox {
  items: InboxItem[]
  counts: InboxCounts
}

export const FILTER_TO_KIND: Record<Exclude<InboxFilter, 'tous'>, InboxKind> = {
  signalements: 'signalement',
  commentaires: 'commentaire',
  verifications: 'verification',
  intentions: 'intention',
}
