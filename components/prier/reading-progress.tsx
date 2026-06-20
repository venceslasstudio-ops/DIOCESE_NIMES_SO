'use client'

import { motion, useScroll, useSpring } from 'motion/react'

import { useAppReducedMotion } from '../../lib/motion'

/**
 * Barre de progression de lecture — filet sage 2.5px en haut de l'écran,
 * lié au défilement de la page. Disparaît en mouvement réduit.
 */
export function ReadingProgress() {
  const reduced = useAppReducedMotion()
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 })

  if (reduced) return null

  return (
    <motion.div
      aria-hidden="true"
      style={{
        scaleX,
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 2.5,
        transformOrigin: '0% 50%',
        background: 'var(--c-sage)',
        zIndex: 60,
      }}
    />
  )
}
