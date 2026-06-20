'use client'

import { animate, useInView } from 'motion/react'
import { useEffect, useRef } from 'react'

import { duration, easeOut, useAppReducedMotion } from '../../lib/motion'

/**
 * Compteur qui monte jusqu'à sa valeur quand il entre dans le viewport
 * (port Magic UI "NumberTicker", simplifié). Mouvement réduit : valeur
 * affichée directement.
 *
 *   <AnimatedNumber value={128} /> messes célébrées
 */
export function AnimatedNumber({
  value,
  className,
  formatter = (n: number) => Math.round(n).toLocaleString('fr-FR'),
}: {
  value: number
  className?: string
  formatter?: (n: number) => string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const reduced = useAppReducedMotion()

  useEffect(() => {
    if (!ref.current) return
    if (reduced || !inView) return
    const node = ref.current
    const controls = animate(0, value, {
      duration: duration.slow * 2,
      ease: easeOut,
      onUpdate: (latest) => {
        node.textContent = formatter(latest)
      },
    })
    return () => {
      controls.stop()
    }
  }, [inView, reduced, value, formatter])

  return (
    <span ref={ref} className={className}>
      {reduced || !inView ? formatter(value) : null}
    </span>
  )
}
