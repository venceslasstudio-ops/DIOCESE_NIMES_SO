'use client'

import { useState, useMemo } from 'react'
import { format, addMonths, subMonths } from 'date-fns'
import { fr } from 'date-fns/locale'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { buildMonthGrid } from '@/lib/calendar/build-month-grid'
import { CATEGORIE_COLORS } from '@/lib/calendar/categorie-colors'
import { EvenementCard } from './evenement-card'
import { EmptyCalendrier } from './empty-calendrier'
import type { EvenementOccurrence } from '@/lib/calendar/expand-rrule'
import { cn } from '@/lib/utils/cn'

export interface CalendrierMoisViewProps {
  occurrences: EvenementOccurrence[]
  moisParam: string
  paroisse?: string
}

const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']

export function CalendrierMoisView({ occurrences, moisParam, paroisse }: CalendrierMoisViewProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [y, m] = moisParam.split('-').map(Number)
  const year = y ?? new Date().getFullYear()
  const month = m ?? (new Date().getMonth() + 1)
  const moisDate = new Date(year, month - 1, 1)

  const [selectedDay, setSelectedDay] = useState<Date | null>(null)

  const grid = useMemo(() => buildMonthGrid(year, month), [year, month])

  const navigateMonth = (dir: 1 | -1) => {
    const newDate = dir === 1 ? addMonths(moisDate, 1) : subMonths(moisDate, 1)
    const newMoisParam = `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}`
    
    const params = new URLSearchParams(searchParams.toString())
    params.set('mois', newMoisParam)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    setSelectedDay(null)
  }

  const getOccurrencesForDay = (date: Date) => {
    return occurrences.filter((o) => o.dateDebut.toDateString() === date.toDateString())
  }

  const selectedOccurrences = selectedDay ? getOccurrencesForDay(selectedDay) : []

  return (
    <div className="space-y-6">
      {/* En-tête Navigation Mois */}
      <div className="flex items-center justify-between bg-card p-4 rounded-xl border border-border/50">
        <button
          onClick={() => { navigateMonth(-1); }}
          aria-label="Mois précédent"
          className="p-2 hover:bg-muted rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        
        <h2 className="text-xl font-bold font-serif capitalize">
          {format(moisDate, 'MMMM yyyy', { locale: fr })}
        </h2>

        <button
          onClick={() => { navigateMonth(1); }}
          aria-label="Mois suivant"
          className="p-2 hover:bg-muted rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Grille du Mois */}
      <div className="bg-card rounded-xl border border-border/50 overflow-hidden">
        <table role="grid" aria-label={`Calendrier de ${format(moisDate, 'MMMM yyyy', { locale: fr })}`} className="w-full border-collapse">
          <thead>
            <tr role="row" className="bg-muted/50 border-b border-border/50">
              {JOURS.map(j => (
                <th key={j} scope="col" abbr={j} className="py-3 text-sm font-semibold text-muted-foreground w-[14.28%]">
                  <span className="hidden sm:inline">{j}</span>
                  <span className="sm:hidden">{j.slice(0, 3)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((week, wi) => (
              <tr key={wi} role="row" className="border-b border-border/50 last:border-0">
                {week.map((cell) => {
                  const dayOccurrences = getOccurrencesForDay(cell.date)
                  const count = dayOccurrences.length
                  // Extraire les catégories uniques pour les points (max 3)
                  const cats = Array.from(new Set(dayOccurrences.map(o => o.categorie)))
                  
                  return (
                    <td
                      key={cell.date.toISOString()}
                      role="gridcell"
                      aria-label={`${format(cell.date, 'EEEE d MMMM', { locale: fr })} : ${count === 0 ? 'aucun événement' : `${count} événement${count > 1 ? 's' : ''}`}`}
                      aria-selected={selectedDay?.toDateString() === cell.date.toDateString()}
                      className={cn(
                        'relative p-2 h-20 sm:h-24 align-top cursor-pointer hover:bg-muted/50 transition-colors border-r border-border/50 last:border-0',
                        !cell.isCurrentMonth && 'text-muted-foreground opacity-50',
                        cell.isToday && 'ring-2 ring-primary ring-inset bg-primary/5',
                        selectedDay?.toDateString() === cell.date.toDateString() && 'bg-primary/10'
                      )}
                      onClick={() => { setSelectedDay(cell.date); }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setSelectedDay(cell.date)
                        }
                      }}
                      tabIndex={0}
                    >
                      <time 
                        dateTime={format(cell.date, 'yyyy-MM-dd')}
                        className={cn(
                          "flex items-center justify-center w-7 h-7 rounded-full text-sm font-medium",
                          cell.isToday && "bg-primary text-primary-foreground"
                        )}
                      >
                        {cell.date.getDate()}
                      </time>
                      
                      {/* Points de couleur */}
                      <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1 flex-wrap px-1">
                        {cats.slice(0, 3).map((cat, i) => {
                          const color = CATEGORIE_COLORS[cat]?.bg?.replace('bg-', 'bg-') || 'bg-slate-400'
                          // To render proper tailwind dot, we extract a solid color from the background class roughly.
                          // It's simpler to just map to a solid text color or specific dot color.
                          const dotColor = CATEGORIE_COLORS[cat]?.text?.replace('text-', 'bg-') || 'bg-slate-500'
                          return (
                            <span 
                              key={i} 
                              className={cn("w-2 h-2 rounded-full", dotColor)}
                              aria-hidden="true"
                            />
                          )
                        })}
                        {cats.length > 3 ? <span className="text-[10px] leading-none text-muted-foreground font-medium" aria-hidden="true">
                            +
                          </span> : null}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Liste des événements du jour sélectionné */}
      {selectedDay ? <div className="mt-8 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <h3 className="text-xl font-serif font-bold text-foreground border-b border-border/50 pb-2">
            {format(selectedDay, 'EEEE d MMMM yyyy', { locale: fr })}
          </h3>
          
          {selectedOccurrences.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedOccurrences.map((occurrence, index) => (
                <EvenementCard
                  key={`${occurrence.evenementId}-${index}`}
                  id={occurrence.evenementId}
                  slug={occurrence.slug}
                  titre={occurrence.titre}
                  dateDebut={occurrence.dateDebut}
                  categorie={occurrence.categorie}
                  categorieSpeciale={occurrence.categorieSpeciale}
                  lieu={occurrence.lieu}
                />
              ))}
            </div>
          ) : (
            <EmptyCalendrier />
          )}
        </div> : null}
    </div>
  )
}
