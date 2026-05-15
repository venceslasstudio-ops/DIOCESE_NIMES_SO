'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Input } from '../../ui/input'
import { Search, X } from 'lucide-react'

interface Props {
  /** Optionnel — liste de prêtres pour filtrage par onglets (réservé usage futur) */
  pretres?: { nom: string }[]
}

export function HomeliesFilters(_props: Props = {}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const pretreParam = searchParams.get('pretre') ?? ''

  const [searchValue, setSearchValue] = useState(pretreParam)

  // Sync state if URL changes externally (back button, etc.)
  useEffect(() => {
    setSearchValue(pretreParam)
  }, [pretreParam])

  const applyFilter = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value && value.trim() !== '') {
        params.set('pretre', value.trim())
      } else {
        params.delete('pretre')
      }

      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [pathname, router, searchParams],
  )

  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setSearchValue(val)

    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      applyFilter(val)
    }, 300)
  }

  const handleClear = () => {
    setSearchValue('')
    applyFilter('')
  }

  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center" role="search">
      <div className="relative w-full max-w-sm">
        <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          type="text"
          placeholder="Filtrer par prêtre (ex: Jean)"
          value={searchValue}
          onChange={handleChange}
          className="pr-10 pl-9"
          aria-label="Rechercher un prêtre"
        />
        {searchValue ? (
          <button
            type="button"
            onClick={handleClear}
            className="text-muted-foreground hover:text-foreground focus:ring-primary absolute top-1/2 right-2 h-5 w-5 -translate-y-1/2 rounded-sm focus:ring-2 focus:outline-none"
            aria-label="Effacer le filtre"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* 
        Le filtre paroisse est déjà géré globalement par le ParishSelector
        qui met à jour le paramètre URL ?paroisse=xxx
      */}
    </div>
  )
}
