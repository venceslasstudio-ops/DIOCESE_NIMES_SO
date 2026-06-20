'use client'

import { motion, type Variants } from 'motion/react'
import type { ReactNode } from 'react'

import { fadeIn, fadeInUp, scaleIn, staggerContainer, useAppReducedMotion } from '../../lib/motion'

type FadeVariant = 'up' | 'fade' | 'scale'

const VARIANTS: Record<FadeVariant, Variants> = {
  up: fadeInUp,
  fade: fadeIn,
  scale: scaleIn,
}

/**
 * Apparition au scroll (whileInView, une seule fois). Wrapper standard pour
 * toute entrée de section ou de carte. En mouvement réduit : contenu statique.
 *
 *   <FadeIn><Card … /></FadeIn>
 *   <FadeIn variant="scale" delay={0.1}>…</FadeIn>
 */
export function FadeIn({
  children,
  variant = 'up',
  delay = 0,
  className,
}: {
  children: ReactNode
  variant?: FadeVariant
  delay?: number
  className?: string
}) {
  const reduced = useAppReducedMotion()
  if (reduced) return <div className={className}>{children}</div>

  return (
    <motion.div
      className={className}
      variants={VARIANTS[variant]}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      transition={delay ? { delay } : undefined}
    >
      {children}
    </motion.div>
  )
}

/**
 * Conteneur staggeré : chaque enfant direct <FadeItem> entre avec 60ms de
 * décalage quand le groupe devient visible. Pour les feeds et grilles.
 */
export function FadeGroup({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useAppReducedMotion()
  if (reduced) return <div className={className}>{children}</div>

  return (
    <motion.div
      className={className}
      variants={staggerContainer}
      initial="hidden"
      whileInView="visible"
      /* amount:'some' — un conteneur plus haut que le viewport ne peut jamais
         atteindre un ratio d'intersection fixe (offices ≈ 8000px) */
      viewport={{ once: true, amount: 'some' }}
    >
      {children}
    </motion.div>
  )
}

/** Enfant d'un FadeGroup — porte le mouvement individuel. */
export function FadeItem({
  children,
  variant = 'up',
  className,
}: {
  children: ReactNode
  variant?: FadeVariant
  className?: string
}) {
  const reduced = useAppReducedMotion()
  if (reduced) return <div className={className}>{children}</div>

  return (
    <motion.div className={className} variants={VARIANTS[variant]}>
      {children}
    </motion.div>
  )
}
