/**
 * Sélecteurs CSS pour le scraping des campagnes de donations.
 * Centralisés ici pour faciliter les mises à jour si le site change de layout.
 *
 * NOMENCLATURE:
 * - v1_* : sélecteurs pour le format actuel
 * - fallback_* : sélecteurs alternatifs si v1 échoue
 */

export interface ScrapingSelectors {
  version: string
  /** Conteneur racine d'une campagne */
  campaignCard: string
  /** Titre de la campagne */
  titre: string
  /** Résumé / description courte */
  resume: string
  /** URL de l'image */
  imageUrl: string
  /** Lien vers la page officielle */
  urlOfficielle: string
  /** Montant cible (optionnel) */
  montantCible: string
  /** Montant collecté (optionnel) */
  montantCollecte: string
  /** Date de début (optionnel) */
  dateDebut: string
  /** Date de fin (optionnel) */
  dateFin: string
  /** Catégorie (optionnel) */
  categorie: string
}

/**
 * Sélecteurs v1 — basés sur la structure WordPress typique du diocèse.
 * À ajuster après inspection réelle du site.
 */
export const SELECTORS_V1: ScrapingSelectors = {
  version: 'v1',
  campaignCard: '.campaign-card, .campagne-item, article.type-campagne, [data-campagne]',
  titre: '.campaign-title, .campagne-titre, h2.entry-title, h3',
  resume: '.campaign-excerpt, .campagne-resume, .entry-summary, p',
  imageUrl: '.campaign-image img, .campagne-image img, .featured-image img, img',
  urlOfficielle: 'a.campaign-link, a.campagne-lien, a.read-more, a',
  montantCible: '.campaign-goal, .campagne-objectif, [data-goal]',
  montantCollecte: '.campaign-raised, .campagne-collecte, [data-raised]',
  dateDebut: '.campaign-start, .campagne-debut, [data-start]',
  dateFin: '.campaign-end, .campagne-fin, [data-end]',
  categorie: '.campaign-category, .categorie, [data-category]',
}

/**
 * Fallbacks si v1 ne trouve rien — sélecteurs plus permissifs.
 */
export const SELECTORS_FALLBACK: ScrapingSelectors = {
  version: 'fallback',
  campaignCard: 'article, .post, .card, [class*="campagn"]',
  titre: 'h2, h3, .title, [class*="titre"]',
  resume: 'p, .excerpt, .summary, [class*="resum"]',
  imageUrl: 'img',
  urlOfficielle: 'a',
  montantCible: '[class*="goal"], [class*="objectif"], [class*="cible"]',
  montantCollecte: '[class*="raised"], [class*="collect"], [class*="montant"]',
  dateDebut: '[class*="start"], [class*="debut"], [class*="date"]',
  dateFin: '[class*="end"], [class*="fin"], [class*="deadline"]',
  categorie: '[class*="categor"], [class*="tag"], [class*="type"]',
}

/** User-Agent éthique et identifiable pour le scraping */
export const SCRAPING_USER_AGENT =
  'Mozilla/5.0 (compatible; ParoissesNimesSudBot/1.0; +https://nimes-sud.catholique.fr/about-bot)'
