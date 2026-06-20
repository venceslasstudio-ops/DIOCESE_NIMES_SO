'use client'

import { motion } from 'motion/react'

import { duration, easeOut, useAppReducedMotion } from '../../lib/motion'

/**
 * Texte qui entre mot par mot (blur + translation), port React Bits "BlurText"
 * adapté au système Lumineux : pas de gradient, pas de bounce, ease système.
 *
 * Réservé aux titres héros (h1/h2) — une seule occurrence par écran.
 * En mouvement réduit : texte statique immédiat.
 */
export function BlurText({
  text,
  className,
  as: Tag = 'span',
  delay = 0,
}: {
  text: string
  className?: string
  as?: 'span' | 'h1' | 'h2' | 'h3' | 'p'
  delay?: number
}) {
  const reduced = useAppReducedMotion()
  const words = text.split(' ')

  if (reduced) return <Tag className={className}>{text}</Tag>

  return (
    <Tag className={className} aria-label={text}>
      {words.map((word, i) => (
        <motion.span
          key={`${word}-${i}`}
          aria-hidden="true"
          style={{ display: 'inline-block', willChange: 'transform, filter' }}
          initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{
            duration: duration.base,
            ease: easeOut,
            delay: delay + i * 0.055,
          }}
        >
          {word}
          {i < words.length - 1 ? ' ' : null}
        </motion.span>
      ))}
    </Tag>
  )
}
