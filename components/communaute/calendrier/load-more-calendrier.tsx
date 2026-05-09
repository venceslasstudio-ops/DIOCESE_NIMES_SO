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
      const res = await loadMoreEvenements({ dateDebut: cursor.toISOString() }, paroisse ?? null)
      if (res.error) {
        console.error('Error loading more events', res.error)
        return
      }
      if (res.occurrences.length > 0) {
        setOccurrences((prev) => [...prev, ...res.occurrences])
        setCursor(res.occurrences[res.occurrences.length - 1]?.dateDebut ?? cursor)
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
    <div className="mt-8 w-full space-y-8">
      {grouped.map((group) => (
        <section key={group.dateKey} className="space-y-4">
          <h2 className="text-foreground border-border/50 border-b pb-2 font-serif text-xl font-bold">
            {formatDateHeader(group.date)}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {group.occurrences.map((occurrence, index) => (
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
        </section>
      ))}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <AgendaItemSkeleton key={String(i)} />
          ))}
        </div>
      ) : null}

      {hasMore && !isLoading ? (
        <div className="flex justify-center pt-4">
          <button
            onClick={() => void loadMore()}
            className="bg-primary/10 hover:bg-primary/20 text-primary focus-visible:ring-primary rounded-full px-6 py-2.5 font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            Charger plus
          </button>
        </div>
      ) : null}
    </div>
  )
}
