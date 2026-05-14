'use client'

import { cn } from '@/lib/utils/cn'

export function SkipLinks() {
  return (
    <nav
      aria-label="Liens d'évitement"
      className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:top-4 focus-within:left-4 focus-within:z-50"
    >
      <a
        href="#main-content"
        className={cn(
          'bg-primary text-primary-foreground inline-block rounded px-4 py-2 text-sm font-medium shadow-lg',
          'focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
        )}
      >
        Aller au contenu principal
      </a>
      <a
        href="#main-nav"
        className={cn(
          'bg-primary text-primary-foreground ml-2 inline-block rounded px-4 py-2 text-sm font-medium shadow-lg',
          'focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
        )}
      >
        Aller à la navigation
      </a>
    </nav>
  )
}
