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

export function CalendrierMoisView({
  occurrences,
  moisParam,
  paroisse: _paroisse,
}: CalendrierMoisViewProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [y, m] = moisParam.split('-').map(Number)
  const year = y ?? new Date().getFullYear()
  const month = m ?? new Date().getMonth() + 1
  const moisDate = new Date(year, month - 1, 1)

  const [selectedDay, setSelectedDay] = useState<Date | null>(null)

  const grid = useMemo(() => buildMonthGrid(year, month), [year, month])

  const navigateMonth = (dir: 1 | -1) => {
    const newDate = dir === 1 ? addMonths(moisDate, 1) : subMonths(moisDate, 1)
    const newMoisParam = `${String(newDate.getFullYear())}-${String(newDate.getMonth() + 1).padStart(2, '0')}`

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
      <div className="bg-card border-border/50 flex items-center justify-between rounded-xl border p-4">
        <button
          onClick={() => {
            navigateMonth(-1)
          }}
          aria-label="Mois précédent"
          className="hover:bg-muted focus-visible:ring-primary rounded-full p-2 transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <h2 className="font-serif text-xl font-bold capitalize">
          {format(moisDate, 'MMMM yyyy', { locale: fr })}
        </h2>

        <button
          onClick={() => {
            navigateMonth(1)
          }}
          aria-label="Mois suivant"
          className="hover:bg-muted focus-visible:ring-primary rounded-full p-2 transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Grille du Mois */}
      <div className="bg-card border-border/50 overflow-hidden rounded-xl border">
        <table
          role="grid"
          aria-label={`Calendrier de ${format(moisDate, 'MMMM yyyy', { locale: fr })}`}
          className="w-full border-collapse"
        >
          <thead>
            <tr role="row" className="bg-muted/50 border-border/50 border-b">
              {JOURS.map((j) => (
                <th
                  key={j}
                  scope="col"
                  abbr={j}
                  className="text-muted-foreground w-[14.28%] py-3 text-sm font-semibold"
                >
                  <span className="hidden sm:inline">{j}</span>
                  <span className="sm:hidden">{j.slice(0, 3)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((week, wi) => (
              <tr key={String(wi)} role="row" className="border-border/50 border-b last:border-0">
                {week.map((cell) => {
                  const dayOccurrences = getOccurrencesForDay(cell.date)
                  const count = dayOccurrences.length
                  // Extraire les catégories uniques pour les points (max 3)
                  const cats = Array.from(new Set(dayOccurrences.map((o) => o.categorie)))

                  return (
                    <td
                      key={cell.date.toISOString()}
                      role="gridcell"
                      aria-label={`${format(cell.date, 'EEEE d MMMM', { locale: fr })} : ${count === 0 ? 'aucun événement' : `${String(count)} événement${count > 1 ? 's' : ''}`}`}
                      aria-selected={selectedDay?.toDateString() === cell.date.toDateString()}
                      className={cn(
                        'hover:bg-muted/50 border-border/50 relative h-20 cursor-pointer border-r p-2 align-top transition-colors last:border-0 sm:h-24',
                        !cell.isCurrentMonth && 'text-muted-foreground opacity-50',
                        cell.isToday && 'ring-primary bg-primary/5 ring-2 ring-inset',
                        selectedDay?.toDateString() === cell.date.toDateString() && 'bg-primary/10',
                      )}
                      onClick={() => {
                        setSelectedDay(cell.date)
                      }}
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
                          'flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium',
                          cell.isToday && 'bg-primary text-primary-foreground',
                        )}
                      >
                        {cell.date.getDate()}
                      </time>

                      {/* Points de couleur */}
                      <div className="absolute right-0 bottom-2 left-0 flex flex-wrap justify-center gap-1 px-1">
                        {cats.slice(0, 3).map((cat, i) => {
                          const fallbackColors = {
                            bg: 'bg-slate-100',
                            text: 'text-slate-800',
                            dark: { bg: 'dark:bg-slate-700', text: 'dark:text-slate-200' },
                          }
                          const catColors =
                            CATEGORIE_COLORS[cat] ?? CATEGORIE_COLORS.autre ?? fallbackColors
                          const dotColor = catColors.text.replace('text-', 'bg-')
                          return (
                            <span
                              key={String(i)}
                              className={cn('h-2 w-2 rounded-full', dotColor)}
                              aria-hidden="true"
                            />
                          )
                        })}
                        {cats.length > 3 ? (
                          <span
                            className="text-muted-foreground text-[10px] leading-none font-medium"
                            aria-hidden="true"
                          >
                            +
                          </span>
                        ) : null}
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
      {selectedDay ? (
        <div className="animate-in fade-in slide-in-from-bottom-4 mt-8 space-y-4 duration-300">
          <h3 className="text-foreground border-border/50 border-b pb-2 font-serif text-xl font-bold">
            {format(selectedDay, 'EEEE d MMMM yyyy', { locale: fr })}
          </h3>

          {selectedOccurrences.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {selectedOccurrences.map((occurrence, index) => (
                <EvenementCard
                  key={`${occurrence.evenementId}-${String(index)}`}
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
        </div>
      ) : null}
    </div>
  )
}
