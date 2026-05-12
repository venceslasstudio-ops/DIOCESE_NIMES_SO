import { describe, it, expect } from 'vitest'

import { STATIC_PAGES } from '@/lib/sitemap/config'
import { getStaticEntries } from '@/lib/sitemap/get-static'

const FORBIDDEN_PREFIXES = [
  '/admin',
  '/parametres',
  '/notifications',
  '/messagerie',
  '/connexion',
  '/onboarding',
  '/auth',
  '/admin-login',
  '/api',
  '/dev',
  '/i/',
  '/_next/',
  '/offline',
  '/newsletter/desabonne',
  '/newsletter/confirmation-reussie',
  '/newsletter/deja-inscrit',
]

const PUBLIC_PAGES = [
  '/',
  '/prier',
  '/prier/homelies',
  '/communaute',
  '/communaute/annonces',
  '/communaute/calendrier',
  '/communaute/groupes',
  '/vie-paroisse',
  '/equipe',
  '/demarches',
  '/legal/mentions-legales',
  '/legal/cgu',
  '/legal/confidentialite',
]

function isUrlExcluded(path: string): boolean {
  return FORBIDDEN_PREFIXES.some((prefix) => path.startsWith(prefix))
}

describe('Sitemap exclusions', () => {
  it('STATIC_PAGES ne contient aucune URL privee', () => {
    const paths = Object.keys(STATIC_PAGES)
    for (const path of paths) {
      expect(isUrlExcluded(path)).toBe(false)
    }
  })

  it('getStaticEntries ne contient aucune URL privee', () => {
    const entries = getStaticEntries()
    for (const entry of entries) {
      expect(isUrlExcluded(entry.loc)).toBe(false)
    }
  })

  it('ne blackliste pas les pages publiques', () => {
    for (const path of PUBLIC_PAGES) {
      expect(isUrlExcluded(path)).toBe(false)
    }
  })

  it('interdit les sous-routes privees', () => {
    expect(isUrlExcluded('/parametres/notifications')).toBe(true)
    expect(isUrlExcluded('/parametres/confidentialite')).toBe(true)
    expect(isUrlExcluded('/admin/utilisateurs')).toBe(true)
  })
})
