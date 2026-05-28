/**
 * État partagé entre le Server Action `submitContact` et son formulaire client.
 */
export type ContactState = {
  ok: boolean
  error: string | null
  /** Snapshot des champs envoyés (pour repopuler en cas d'erreur). */
  values: {
    paroisseSlug: string
    sujet: string
    message: string
    emailContact: string
    telephone: string
    consentement: boolean
  } | null
  /**
   * Indique si l'e-mail a été effectivement envoyé (Resend OK) ou seulement
   * journalisé (clé absente / erreur réseau). Utile pour adapter le message
   * de succès.
   */
  emailSent: boolean
}

export const initialContactState: ContactState = {
  ok: false,
  error: null,
  values: null,
  emailSent: false,
}
