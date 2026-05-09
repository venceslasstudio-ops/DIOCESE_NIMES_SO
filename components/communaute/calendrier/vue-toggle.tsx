'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

export function VueToggle() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const currentVue = searchParams.get('vue') === 'mois' ? 'mois' : 'agenda'

  const setVue = useCallback(
    (vue: 'agenda' | 'mois') => {
      const params = new URLSearchParams(searchParams.toString())
      params.set('vue', vue)
      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [pathname, router, searchParams],
  )

  return (
    <div
      role="group"
      aria-label="Vues du calendrier"
      className="inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground"
    >
      <button
        type="button"
        role="radio"
        aria-checked={currentVue === 'agenda'}
        onClick={() => { setVue('agenda'); }}
        className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${
          currentVue === 'agenda'
            ? 'bg-background text-foreground shadow-sm'
            : 'hover:bg-background/50 hover:text-foreground'
        }`}
      >
        Agenda
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={currentVue === 'mois'}
        onClick={() => { setVue('mois'); }}
        className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${
          currentVue === 'mois'
            ? 'bg-background text-foreground shadow-sm'
            : 'hover:bg-background/50 hover:text-foreground'
        }`}
      >
        Mois
      </button>
    </div>
  )
}
