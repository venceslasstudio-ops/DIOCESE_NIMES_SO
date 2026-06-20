import type { Variants } from 'motion/react'

import { duration, easeOut, staggerChildren } from './tokens'

/**
 * Variants Motion réutilisables — le vocabulaire d'entrée du design Lumineux.
 * Convention : les conteneurs orchestrent (`stagger`), les enfants déclarent
 * un seul mouvement simple. Pas de bounce, pas de rotation décorative.
 */

/** Entrée standard : translation 12px + fade, l'équivalent Motion de .fade-in-up */
export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: duration.base, ease: easeOut },
  },
}

/** Fade simple sans translation — pour les surfaces larges (héros, fonds) */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: duration.base, ease: easeOut },
  },
}

/** Légère croissance depuis 97% — cartes mises en avant, dialogs */
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.97 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: duration.base, ease: easeOut },
  },
}

/** Conteneur orchestrateur : stagger les enfants qui portent fadeInUp/scaleIn */
export const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren, delayChildren: 0.05 },
  },
}
