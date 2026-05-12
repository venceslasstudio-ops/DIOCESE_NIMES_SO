import type { DemarcheIcone } from '../../lib/demarches/schema'

interface DemarcheIconProps {
  name: DemarcheIcone
  className?: string
  /** Décoratif par défaut (titre adjacent porte le sens). */
  ariaHidden?: boolean
}

/**
 * 8 SVG inline minimalistes. Tracé linéaire neutre, héritent `currentColor`.
 * Chaque path est <1 kB, total ~6 kB bundle (cf. AC-9).
 */
export function DemarcheIcon({ name, className, ariaHidden = true }: DemarcheIconProps) {
  const props = {
    width: 32,
    height: 32,
    viewBox: '0 0 32 32',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': ariaHidden,
    focusable: false,
  }

  switch (name) {
    case 'water':
      // Goutte d'eau (baptême)
      return (
        <svg {...props}>
          <path d="M16 4c4 6 7 10 7 14a7 7 0 1 1-14 0c0-4 3-8 7-14Z" />
          <path d="M13 18c0 2 1 4 3 4" opacity={0.6} />
        </svg>
      )
    case 'bread':
      // Pain rond (eucharistie)
      return (
        <svg {...props}>
          <circle cx="16" cy="16" r="10" />
          <path d="M16 9v14M9 16h14" opacity={0.6} />
        </svg>
      )
    case 'cross':
      // Croix (confession)
      return (
        <svg {...props}>
          <path d="M16 5v22M9 12h14" />
        </svg>
      )
    case 'rings':
      // Deux anneaux entrelacés (mariage)
      return (
        <svg {...props}>
          <circle cx="12" cy="18" r="7" />
          <circle cx="20" cy="18" r="7" />
        </svg>
      )
    case 'candle':
      // Bougie (obsèques)
      return (
        <svg {...props}>
          <path d="M16 4c-2 2-2 4 0 6 2-2 2-4 0-6Z" />
          <rect x="12" y="11" width="8" height="16" rx="1" />
          <path d="M14 27h4" opacity={0.6} />
        </svg>
      )
    case 'door':
      // Porte ouverte (accueil)
      return (
        <svg {...props}>
          <path d="M8 27V7l10-2v22" />
          <path d="M8 27h14" />
          <circle cx="15" cy="17" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'dove':
      // Colombe stylisée (confirmation)
      return (
        <svg {...props}>
          <path d="M5 18c4 0 7-3 9-7 1 4 4 6 8 6-2 4-6 7-9 7-4 0-7-2-8-6Z" />
          <path d="M22 15l3-3" opacity={0.6} />
        </svg>
      )
    case 'flame':
      // Flamme (profession de foi)
      return (
        <svg {...props}>
          <path d="M16 4c1 4 6 6 6 12a6 6 0 1 1-12 0c0-3 2-5 3-8 1 2 2 3 3 4 0-3 0-5 0-8Z" />
        </svg>
      )
    default: {
      const _exhaustive: never = name
      return _exhaustive
    }
  }
}
