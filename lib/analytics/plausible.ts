'use client'

/**
 * Helper Plausible analytics — cookie-less, RGPD-friendly.
 * Appel côté client uniquement (Server Components → pas d'appel JS browser).
 * Ne rien tracker en dev pour ne pas polluer les stats prod.
 *
 * Goals définis dans Plausible : Inscription, Connexion, Inscription événement,
 * Don clicked, Newsletter opt-in
 */

type PlausibleProps = Record<string, string | number | boolean>

declare global {
  interface Window {
    plausible?: (event: string, options?: { props?: PlausibleProps; callback?: () => void }) => void
  }
}

export function trackEvent(name: string, props?: PlausibleProps): void {
  if (typeof window === 'undefined') return
  if (process.env.NODE_ENV !== 'production') return
  if (typeof window.plausible !== 'function') return
  window.plausible(name, props ? { props } : undefined)
}

export const PlausibleGoal = {
  Inscription: 'Inscription',
  Connexion: 'Connexion',
  InscriptionEvenement: 'Inscription événement',
  DonClicked: 'Don clicked',
  NewsletterOptIn: 'Newsletter opt-in',
  VoiceSearchTriggered: 'Voice Search Triggered',
  VoiceSearchCompleted: 'Voice Search Completed',
  VoiceSearchError: 'Voice Search Error',
} as const

export type PlausibleGoalName = (typeof PlausibleGoal)[keyof typeof PlausibleGoal]
