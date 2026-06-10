'use client'

import { useReducedMotion } from 'motion/react'
import { useSyncExternalStore } from 'react'

type ReducedMotionPref = 'auto' | 'always' | 'never'

function subscribe(callback: () => void): () => void {
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-reduced-motion'],
  })
  return () => {
    observer.disconnect()
  }
}

function getSnapshot(): ReducedMotionPref {
  const value = document.documentElement.dataset.reducedMotion
  return value === 'always' || value === 'never' ? value : 'auto'
}

function getServerSnapshot(): ReducedMotionPref {
  return 'auto'
}

/**
 * Vrai si les animations doivent être réduites — combine la préférence
 * système (prefers-reduced-motion) et l'override app de /parametres/apparence
 * (data-reduced-motion = auto | always | never sur <html>).
 *
 * Toute animation Motion non triviale doit consulter ce hook et fournir
 * une alternative statique (opacity seule ou rien).
 */
export function useAppReducedMotion(): boolean {
  const systemReduced = useReducedMotion() ?? false
  const appPref = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  if (appPref === 'always') return true
  if (appPref === 'never') return false
  return systemReduced
}
