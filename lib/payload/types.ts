// Re-exports + utilities. Évite de référencer les noms générés par Payload
// (parfois pluralisés bizarrement, ex. `Paroiss`) depuis chaque feature.

import type {
  Branding as BrandingGlobal,
  Config as PayloadConfig,
  LegalText,
  Media,
  Paroisse as ParoisseGenerated,
  Setting as SettingsGlobal,
  Utilisateur,
} from '@/payload-types'

export type Maybe<T> = T | null | undefined

// Profondeur de population (depth) → on garde un alias générique pour usage futur.
// Pour l'instant `WithDepth` est un passe-plat ; il documente l'intention.
export type WithDepth<T, _D extends number = 1> = T

export type Paroisse = ParoisseGenerated
export type {
  BrandingGlobal as Branding,
  LegalText,
  Media,
  PayloadConfig,
  SettingsGlobal as Settings,
  Utilisateur,
}

export type CollectionSlug = keyof PayloadConfig['collections']
export type GlobalSlug = keyof PayloadConfig['globals']
