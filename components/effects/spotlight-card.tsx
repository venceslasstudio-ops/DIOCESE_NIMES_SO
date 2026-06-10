'use client'

import { useMotionTemplate, useMotionValue, motion } from 'motion/react'
import type { PointerEvent, ReactNode } from 'react'

import { useAppReducedMotion } from '../../lib/motion'

/**
 * Carte avec halo qui suit le pointeur — port Aceternity/React Bits
 * "SpotlightCard" recolorisé Lumineux : halo sage très doux, jamais violet,
 * jamais en fond de page. Desktop pointeur fin uniquement (no-op tactile).
 *
 * Le wrapper ne stylise rien d'autre : passer la carte existante en enfant
 * et le className habituel (bordure, fond, radius) sur le wrapper.
 */
export function SpotlightCard({
  children,
  className,
  spotlightColor = 'rgba(122, 158, 126, 0.14)',
}: {
  children: ReactNode
  className?: string
  spotlightColor?: string
}) {
  const reduced = useAppReducedMotion()
  const x = useMotionValue(-200)
  const y = useMotionValue(-200)
  const background = useMotionTemplate`radial-gradient(280px circle at ${x}px ${y}px, ${spotlightColor}, transparent 75%)`

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    const bounds = e.currentTarget.getBoundingClientRect()
    x.set(e.clientX - bounds.left)
    y.set(e.clientY - bounds.top)
  }

  const onPointerLeave = () => {
    x.set(-200)
    y.set(-200)
  }

  if (reduced) return <div className={className}>{children}</div>

  return (
    <div
      className={className}
      style={{ position: 'relative', overflow: 'hidden' }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <motion.div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background,
          pointerEvents: 'none',
        }}
      />
      <div style={{ position: 'relative' }}>{children}</div>
    </div>
  )
}
