import { cn } from '@/lib/utils/cn'

interface CouleurBadgeProps {
  couleur: string
  className?: string
}

export function CouleurLiturgiqueBadge({ couleur, className }: CouleurBadgeProps) {
  const normalizedCouleur = couleur.toLowerCase().trim()

  let colorClasses =
    'bg-neutral-100 border-neutral-300 text-neutral-800 dark:bg-neutral-900/50 dark:border-neutral-700 dark:text-neutral-300'
  const label = normalizedCouleur.charAt(0).toUpperCase() + normalizedCouleur.slice(1)

  switch (normalizedCouleur) {
    case 'vert':
      colorClasses =
        'bg-green-100 border-green-300 text-green-800 dark:bg-green-950/40 dark:border-green-800/60 dark:text-green-300'
      break
    case 'blanc':
      colorClasses =
        'bg-neutral-50 border-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:border-neutral-600 dark:text-neutral-200'
      break
    case 'rouge':
      colorClasses =
        'bg-red-100 border-red-300 text-red-800 dark:bg-red-950/40 dark:border-red-800/60 dark:text-red-300'
      break
    case 'violet':
      colorClasses =
        'bg-purple-100 border-purple-300 text-purple-800 dark:bg-purple-950/40 dark:border-purple-800/60 dark:text-purple-300'
      break
    case 'rose':
      colorClasses =
        'bg-pink-100 border-pink-300 text-pink-800 dark:bg-pink-950/40 dark:border-pink-800/60 dark:text-pink-300'
      break
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        colorClasses,
        className,
      )}
    >
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  )
}
