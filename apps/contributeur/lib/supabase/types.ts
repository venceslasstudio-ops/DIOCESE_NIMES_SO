/**
 * Types minimaux pour les tables Payload exposées via Supabase, côté contributeur.
 * Reflet partiel des collections Payload (`collections/*.ts`) — on étend au fur
 * et à mesure des besoins. Pas d'import de payload-types pour rester léger.
 */

export interface LexicalNode {
  type: string
  text?: string
  format?: number | string
  tag?: string | null
  children?: LexicalNode[]
  [key: string]: unknown
}
export interface LexicalRoot {
  root: { type: 'root'; children: LexicalNode[] }
}

export type DbStatutAnnonce = 'draft' | 'review' | 'published' | 'archived'
/** UI extended status (chip) — superset compatible avec `ContentStatus` du composant StatusChip. */
export type UiStatut = 'draft' | 'pending' | 'published' | 'rejected' | 'scheduled' | 'archived'

export interface ParoisseRow {
  id: number
  nom: string
  nom_court: string | null
  slug: string
  couleur: string | null
}

export interface UtilisateurRow {
  id: number
  supabase_uid: string | null
  nom: string | null
  email: string | null
  role: string | null
  photo_url: string | null
  bio: string | null
  job_title: string | null
  slug: string | null
  paroisse_id: number | null
  categorie_pastorale: string | null
  ordre_affichage: number | null
  public_profile: boolean | null
  verifie: boolean | null
  archived: boolean | null
  suspended_until: string | null
  warnings_count: number | null
  created_at: string | null
  updated_at: string | null
}

export interface AnnonceRow {
  id: number
  titre: string
  slug: string | null
  contenu: LexicalRoot | null
  extrait: string | null
  paroisse_id: number | null
  categorie: string | null
  statut: DbStatutAnnonce | null
  photo_id: number | null
  lien_externe: string | null
  date_expiration: string | null
  auteur_id: number | null
  published_at: string | null
  updated_at: string
  created_at: string
}

export interface EvenementRow {
  id: number
  titre: string
  slug: string | null
  description: LexicalRoot | null
  date_debut: string
  date_fin: string | null
  rrule: string | null
  lieu: string | null
  categorie: string | null
  categorie_speciale: string | null
  statut: string | null
  updated_at: string
  created_at: string
}

export interface HomelieRow {
  id: number
  titre: string
  slug: string | null
  pretre: string | null
  paroisse_id: number | null
  date: string
  audio_id: number | null
  transcript: LexicalRoot | null
  updated_at: string
}

export interface GroupeRow {
  id: number
  nom: string
  slug: string | null
  description: LexicalRoot | null
  paroisse_id: number | null
  categorie_groupe: string | null
  responsable_nom: string | null
  responsable_email: string | null
  responsable_telephone: string | null
  actif: boolean | null
  statut: string | null
  ordre_priorite: number | null
}

export interface VieParoisseRow {
  id: number
  type: 'deces' | 'mariage' | 'bapteme'
  statut: string | null
  slug: string | null
  nom_principal: string | null
  nom_secondaire: string | null
  date_evenement: string | null
  paroisse_id: number | null
  description: LexicalRoot | null
  consentement_photo: boolean | null
  consentement_publication: boolean | null
  created_at: string
  updated_at: string
}

export interface IntentionRow {
  id: number
  texte: string
  anonyme: boolean | null
  prenom: string | null
  statut: 'pending' | 'approved' | 'rejected' | null
  flagged_for_moderation: boolean | null
  created_at: string
}

export interface NotificationRow {
  id: number
  user_id: number
  type: string
  title: string
  body: string | null
  url: string | null
  image_url: string | null
  read: boolean | null
  read_at: string | null
  group_key: string | null
  meta: Record<string, unknown> | null
  created_at: string
}

export interface ModerationTicketRow {
  id: number
  type: 'commentaire' | 'annonce' | null
  target_id: string | null
  motif: string | null
  details: string | null
  signale_par_id: number | null
  statut: 'en_attente' | 'en_traitement' | 'resolu' | 'rejete' | null
  note_moderateur: string | null
  traite_par_id: number | null
  created_at: string
  updated_at: string
}

export interface AuditLogRow {
  id: number
  user_id: string
  action: string
  target_type: string
  target_id: string
  payload_diff: Record<string, unknown> | null
  created_at: string
}

export interface MissionRow {
  id: number
  titre: string
  slug: string | null
  description: LexicalRoot | null
  paroisse_id: number | null
  categoriemission: string | null
  urgence: 'normale' | 'urgente' | null
  date_debut: string | null
  date_fin: string | null
  nb_volontaires_min: number | null
  nb_volontaires_max: number | null
  statut: 'ouverte' | 'pourvue' | 'annulee' | 'terminee' | null
  contact_nom: string | null
  created_at: string
  updated_at: string
}
