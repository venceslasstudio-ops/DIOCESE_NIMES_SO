/**
 * Types minimaux pour les tables Payload exposées via Supabase.
 * Copiés/extraits de `payload-types.ts` du repo principal (lecture seule).
 *
 * On n'importe PAS le `Database` complet pour rester léger côté bundle.
 * Au besoin on étend ce fichier au fur et à mesure des migrations de pages.
 */

export interface ParoisseRow {
  id: number
  nom: string
  nom_court?: string | null
  slug: string
  adresse: string | null
  telephone: string | null
  email: string | null
  photo_couv_url: string | null
  couleur: string | null
  horaires_ete: unknown | null
  horaires_hiver: unknown | null
  horaires_actifs: 'ete' | 'hiver' | null
  adoration: string | null
  confession: string | null
  chapelet: string | null
  coordonnees_gps_lat: number | null
  coordonnees_gps_lng: number | null
  description: unknown | null
  couleur_liturgique_if_principale: boolean | null
  ordre_affichage: number | null
  statut_enrichissement?: 'minimal' | 'partiel' | 'complet' | null
  updated_at: string
  created_at: string
}

export interface BrandingRow {
  id: number
  logo_main_url: string | null
  logo_footer_url: string | null
  app_icon_svg_url: string | null
  og_default_image_url: string | null
  color_primary_override: string | null
  color_accent_override: string | null
  app_name: string | null
  app_short_name: string | null
  meta_description: string | null
  updated_at: string | null
  created_at: string | null
}

export interface SettingRow {
  id: number
  default_parish_id: number | null
  urgency_phone: string | null
  urgency_label: string | null
  dpo_contact: string | null
  diocese_donations_url: string | null
  wp_diocese_url: string | null
  messes_info_url: string | null
  aelf_fallback_url: string | null
  enable_maintenance: boolean | null
  maintenance_message: unknown | null
  updated_at: string | null
  created_at: string | null
}

/** DTO post-mapping snake_case → camelCase, exposé à l'UI. */
export interface Paroisse {
  id: number
  nom: string
  nomCourt: string | null
  slug: string
  adresse: string | null
  telephone: string | null
  email: string | null
  photoCouvUrl: string | null
  couleur: string | null
  horairesEte: unknown | null
  horairesHiver: unknown | null
  horairesActifs: 'ete' | 'hiver' | null
  adoration: string | null
  confession: string | null
  chapelet: string | null
  coordonneesGps: { lat: number | null; lng: number | null } | null
  description: unknown | null
  couleurLiturgiqueIfPrincipale: boolean | null
  ordreAffichage: number | null
  statutEnrichissement: 'minimal' | 'partiel' | 'complet' | null
}

export interface Branding {
  appName: string
  appShortName: string
  metaDescription: string
  logoMainUrl: string | null
  logoFooterUrl: string | null
  ogDefaultImageUrl: string | null
  colorPrimaryOverride: string | null
  colorAccentOverride: string | null
}

export interface SiteSettings {
  defaultParishSlug: string | null
  urgencyPhone: string | null
  urgencyLabel: string | null
  dpoContact: string | null
  dioceseDonationsUrl: string | null
  wpDioceseUrl: string | null
  enableMaintenance: boolean
}

/* ─────────────────────────────────────────────────────────────
   Phase 3a — Sections publiques lecture seule
   ───────────────────────────────────────────────────────────── */

/** Lexical richText minimal — `unknown` côté contenu, on délègue le rendu à un walker simple. */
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

export interface HomelieRow {
  id: number
  titre: string
  slug: string
  pretre: string
  paroisse_id: number | null
  date: string
  audio_id: number | null
  transcript: LexicalRoot | null
  updated_at: string
  created_at: string
}

export interface Homelie {
  id: number
  titre: string
  slug: string
  pretre: string
  paroisseId: number | null
  date: string
  audioUrl: string | null
  audioDuration: number | null
  transcript: LexicalRoot | null
  updatedAt: string
}

export interface AnnonceRow {
  id: number
  titre: string
  slug: string
  contenu: LexicalRoot | null
  extrait: string | null
  paroisse_id: number | null
  categorie: string | null
  statut: string | null
  photo_id: number | null
  lien_externe: string | null
  date_expiration: string | null
  auteur_id: number | null
  published_at: string | null
  updated_at: string
  created_at: string
}

export interface Annonce {
  id: number
  titre: string
  slug: string
  contenu: LexicalRoot | null
  extrait: string | null
  paroisseId: number | null
  categorie: string | null
  photoUrl: string | null
  lienExterne: string | null
  publishedAt: string | null
  updatedAt: string
}

export interface EvenementRow {
  id: number
  titre: string
  slug: string
  description: LexicalRoot | null
  date_debut: string
  date_fin: string | null
  rrule: string | null
  lieu: string | null
  lieu_gps_lat: number | null
  lieu_gps_lng: number | null
  places: number | null
  inscription_active: boolean | null
  categorie: string | null
  categorie_speciale: string | null
  image_id: number | null
  statut: string | null
  updated_at: string
  created_at: string
}

export interface Evenement {
  id: number
  titre: string
  slug: string
  description: LexicalRoot | null
  dateDebut: string
  dateFin: string | null
  lieu: string | null
  categorie: string | null
  categorieSpeciale: string | null
  paroisseIds: number[]
}

export interface GroupeRow {
  id: number
  nom: string
  slug: string
  description: LexicalRoot | null
  paroisse_id: number | null
  categorie_groupe: string | null
  responsable_nom: string | null
  responsable_email: string | null
  responsable_telephone: string | null
  image_id: number | null
  actif: boolean | null
  ordre_priorite: number | null
  statut: string | null
  updated_at: string
  created_at: string
}

export interface Groupe {
  id: number
  nom: string
  slug: string
  description: LexicalRoot | null
  paroisseId: number | null
  categorie: string | null
  responsableNom: string | null
  responsableEmail: string | null
  responsableTelephone: string | null
  actif: boolean
  ordrePriorite: number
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
  pretre_id: number | null
  description: LexicalRoot | null
  photo_id: number | null
  consentement_photo: boolean | null
  consentement_publication: boolean | null
  updated_at: string
  created_at: string
}

export interface DecesEntry {
  id: number
  slug: string | null
  nomPrincipal: string | null
  dateEvenement: string | null
  paroisseId: number | null
  description: LexicalRoot | null
}
