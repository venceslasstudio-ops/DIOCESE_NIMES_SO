'use client'

import { useState } from 'react'
import { loadMoreEvenements } from '@/app/actions/load-more-evenements'
import { EvenementCard } from './evenement-card'
import { AgendaItemSkeleton } from './agenda-item-skeleton'
import { groupOccurrencesByDay } from '@/lib/calendar/group-by-day'
import { format, isToday, isTomorrow } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { EvenementOccurrence } from '@/lib/calendar/expand-rrule'

function formatDateHeader(date: Date): string {
  if (isToday(date)) return "Aujourd'hui"
  if (isTomorrow(date)) return 'Demain'
  const dayStr = format(date, 'EEEE d MMMM', { locale: fr })
  return dayStr.charAt(0).toUpperCase() + dayStr.slice(1)
}

export function LoadMoreCalendrier({
  lastOccurrenceDate,
  paroisse,
}: {
  lastOccurrenceDate: Date
  paroisse?: string
}) {
  const [occurrences, setOccurrences] = useState<EvenementOccurrence[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [cursor, setCursor] = useState(lastOccurrenceDate)

  const loadMore = async () => {
    setIsLoading(true)
    try {
      const res = await loadMoreEvenements({ dateDebut: cursor.toISOString() }, paroisse || null)
      if (res.error) {
        console.error('Error loading more events', res.error)
        return
      }
      if (res.occurrences.length > 0) {
        setOccurrences((prev) => [...prev, ...res.occurrences])
        setCursor(res.occurrences[res.occurrences.length - 1]!.dateDebut)
      }
      setHasMore(res.hasMore)
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }

  const grouped = groupOccurrencesByDay(occurrences)

  return (
    <div className="w-full space-y-8 mt-8">
      {grouped.map((group) => (
        <section key={group.dateKey} className="space-y-4">
          <h2 className="text-xl font-serif font-bold text-foreground border-b border-border/50 pb-2">
            {formatDateHeader(group.date)}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {group.occurrences.map((occurrence, index) => (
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
        </section>
      ))}

      {isLoading ? <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <AgendaItemSkeleton key={i} />
          ))}
        </div> : null}

      {hasMore && !isLoading ? <div className="flex justify-center pt-4">
          <button
            onClick={loadMore}
            className="px-6 py-2.5 bg-primary/10 hover:bg-primary/20 text-primary font-medium rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Charger plus
          </button>
        </div> : null}
    </div>
  )
}
