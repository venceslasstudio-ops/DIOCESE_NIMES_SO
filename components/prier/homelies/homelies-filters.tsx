'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useCallback, useRef } from 'react'
import { Input } from '../../ui/input'
import { Search, X } from 'lucide-react'

export function HomeliesFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const pretreParam = searchParams.get('pretre') ?? ''
  
  const formRef = useRef<HTMLFormElement>(null)

  const handleSubmit = useCallback((e?: React.SyntheticEvent) => {
    if (e) e.preventDefault()
    
    if (!formRef.current) return
    const formData = new FormData(formRef.current)
    const pretre = formData.get('pretre') as string
    
    const params = new URLSearchParams(searchParams.toString())
    if (pretre && pretre.trim() !== '') {
      params.set('pretre', pretre.trim())
    } else {
      params.delete('pretre')
    }
    
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }, [pathname, router, searchParams])

  const handleClear = () => {
    if (formRef.current) {
      const input = formRef.current.elements.namedItem('pretre')
      if (input instanceof HTMLInputElement) {
        input.value = ''
      }
      handleSubmit()
    }
  }

  // Submit automatically when typing (with debounce)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const handleChange = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      handleSubmit()
    }, 400)
  }

  return (
    <form 
      ref={formRef}
      onSubmit={handleSubmit}
      className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center"
      role="search"
    >
      <div className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          name="pretre"
          placeholder="Filtrer par prêtre (ex: Jean)"
          defaultValue={pretreParam}
          onChange={handleChange}
          className="pl-9 pr-10"
          aria-label="Rechercher un prêtre"
        />
        {pretreParam ? <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 h-5 w-5 -translate-y-1/2 rounded-sm text-muted-foreground hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Effacer le filtre"
          >
            <X className="h-4 w-4" />
          </button> : null}
      </div>
      
      {/* 
        Le filtre paroisse est déjà géré globalement par le ParishSelector
        qui met à jour le paramètre URL ?paroisse=xxx
      */}
    </form>
  )
}
