/**
 * Configuration des priorités et changefreq pour le sitemap.
 * Source de vérité : Story 7.4 AC-2.
 */

export type Changefreq = 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'

export interface SitemapEntryConfig {
  changefreq: Changefreq
  priority: number
}

export const STATIC_PAGES: Record<string, SitemapEntryConfig> = {
  '/': { changefreq: 'daily', priority: 1.0 },
  '/prier': { changefreq: 'daily', priority: 0.8 },
  '/prier/homelies': { changefreq: 'daily', priority: 0.8 },
  '/communaute': { changefreq: 'weekly', priority: 0.8 },
  '/communaute/annonces': { changefreq: 'daily', priority: 0.8 },
  '/communaute/calendrier': { changefreq: 'weekly', priority: 0.7 },
  '/communaute/groupes': { changefreq: 'weekly', priority: 0.7 },
  '/vie-paroisse': { changefreq: 'weekly', priority: 0.7 },
  '/equipe': { changefreq: 'weekly', priority: 0.6 },
  '/demarches': { changefreq: 'monthly', priority: 0.9 },
  '/veille-obseques': { changefreq: 'monthly', priority: 0.9 },
  '/legal/mentions-legales': { changefreq: 'yearly', priority: 0.3 },
  '/legal/cgu': { changefreq: 'yearly', priority: 0.3 },
  '/legal/confidentialite': { changefreq: 'yearly', priority: 0.3 },
}

export const PAROISSE_CONFIG: SitemapEntryConfig = {
  changefreq: 'weekly',
  priority: 0.9,
}

export const DEMARCHE_HUB_CONFIG: SitemapEntryConfig = {
  changefreq: 'monthly',
  priority: 0.9,
}

export const DEMARCHE_DETAIL_CONFIG: SitemapEntryConfig = {
  changefreq: 'monthly',
  priority: 0.7,
}

export function getAnnoncePriority(publishedAt: string | null | undefined): number {
  if (!publishedAt) return 0.5
  const daysSince = (Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60 * 24)
  return daysSince < 30 ? 0.8 : 0.5
}

export function getHomeliePriority(date: string | null | undefined): number {
  if (!date) return 0.4
  const daysSince = (Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24)
  return daysSince < 30 ? 0.7 : 0.4
}

export function getEvenementPriority(startAt: string | null | undefined): number {
  if (!startAt) return 0.3
  return new Date(startAt) > new Date() ? 0.7 : 0.3
}

export const EQUIPE_CONFIG: SitemapEntryConfig = {
  changefreq: 'monthly',
  priority: 0.6,
}

export const GROUPE_CONFIG: SitemapEntryConfig = {
  changefreq: 'monthly',
  priority: 0.6,
}
