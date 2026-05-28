import type {
  ParoisseRow,
  Paroisse,
  BrandingRow,
  Branding,
  SettingRow,
  SiteSettings,
} from '../supabase/types'

export function mapParoisse(row: ParoisseRow): Paroisse {
  return {
    id: row.id,
    nom: row.nom,
    nomCourt: row.nom_court ?? null,
    slug: row.slug,
    adresse: row.adresse,
    telephone: row.telephone,
    email: row.email,
    photoCouvUrl: row.photo_couv_url,
    couleur: row.couleur,
    horairesEte: row.horaires_ete,
    horairesHiver: row.horaires_hiver,
    horairesActifs: row.horaires_actifs,
    adoration: row.adoration,
    confession: row.confession,
    chapelet: row.chapelet,
    coordonneesGps:
      row.coordonnees_gps_lat == null && row.coordonnees_gps_lng == null
        ? null
        : { lat: row.coordonnees_gps_lat, lng: row.coordonnees_gps_lng },
    description: row.description,
    couleurLiturgiqueIfPrincipale: row.couleur_liturgique_if_principale,
    ordreAffichage: row.ordre_affichage,
    statutEnrichissement: row.statut_enrichissement ?? null,
  }
}

const DEFAULT_BRANDING: Branding = {
  appName: 'Paroisse Nîmes Sud-Ouest',
  appShortName: 'Nîmes Sud-Ouest Catho',
  metaDescription: 'Paroisse Nîmes Sud-Ouest — communauté des 5 paroisses catholiques.',
  logoMainUrl: null,
  logoFooterUrl: null,
  ogDefaultImageUrl: null,
  colorPrimaryOverride: null,
  colorAccentOverride: null,
}

export function mapBranding(row: BrandingRow | null): Branding {
  if (!row) return DEFAULT_BRANDING
  return {
    appName: row.app_name ?? DEFAULT_BRANDING.appName,
    appShortName: row.app_short_name ?? DEFAULT_BRANDING.appShortName,
    metaDescription: row.meta_description ?? DEFAULT_BRANDING.metaDescription,
    logoMainUrl: row.logo_main_url,
    logoFooterUrl: row.logo_footer_url,
    ogDefaultImageUrl: row.og_default_image_url,
    colorPrimaryOverride: row.color_primary_override,
    colorAccentOverride: row.color_accent_override,
  }
}

const DEFAULT_SETTINGS: SiteSettings = {
  defaultParishSlug: null,
  urgencyPhone: null,
  urgencyLabel: null,
  dpoContact: null,
  dioceseDonationsUrl: null,
  wpDioceseUrl: null,
  enableMaintenance: false,
}

export function mapSettings(
  row: SettingRow | null,
  defaultParishSlug: string | null,
): SiteSettings {
  if (!row) return DEFAULT_SETTINGS
  return {
    defaultParishSlug,
    urgencyPhone: row.urgency_phone,
    urgencyLabel: row.urgency_label,
    dpoContact: row.dpo_contact,
    dioceseDonationsUrl: row.diocese_donations_url,
    wpDioceseUrl: row.wp_diocese_url,
    enableMaintenance: Boolean(row.enable_maintenance),
  }
}
