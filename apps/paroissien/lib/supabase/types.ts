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
