/**
 * Tokens d'animation partagés — miroir JS des variables CSS de globals.css
 * (--motion-fast: 150ms, --motion-base: 300ms, --motion-ease).
 * Toute animation Motion doit puiser ici, jamais de valeurs magiques inline.
 */

export const duration = {
  /** Micro-interactions : hover, press, toggle (150ms) */
  fast: 0.15,
  /** Transitions standard : apparition de cartes, panneaux (300ms) */
  base: 0.3,
  /** Entrées orchestrées : héros, séquences staggerées (500ms) */
  slow: 0.5,
} as const

/** cubic-bezier(0.4, 0, 0.2, 1) — l'ease système du design Lumineux */
export const easeSystem = [0.4, 0, 0.2, 1] as const

/** Ease de sortie douce pour les entrées d'éléments (decelerate) */
export const easeOut = [0.16, 1, 0.3, 1] as const

/** Spring discret pour le dock et les indicateurs actifs */
export const springGentle = {
  type: 'spring',
  stiffness: 380,
  damping: 32,
  mass: 0.8,
} as const

/** Spring plus vif pour la magnification du dock */
export const springSnappy = {
  type: 'spring',
  stiffness: 520,
  damping: 30,
  mass: 0.6,
} as const

/** Décalage standard entre enfants d'une séquence staggerée */
export const staggerChildren = 0.06
