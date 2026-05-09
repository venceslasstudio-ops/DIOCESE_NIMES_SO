import { format, isToday, isTomorrow } from 'date-fns'
import { fr } from 'date-fns/locale'
import { EvenementCard } from './evenement-card'
import { groupOccurrencesByDay } from '@/lib/calendar/group-by-day'
import type { EvenementOccurrence } from '@/lib/calendar/expand-rrule'
import { EmptyCalendrier } from './empty-calendrier'
import { LoadMoreCalendrier } from './load-more-calendrier'

export interface CalendrierAgendaViewProps {
  initialOccurrences: EvenementOccurrence[]
  hasMore: boolean
  paroisse?: string
}

function formatDateHeader(date: Date): string {
  if (isToday(date)) return "Aujourd'hui"
  if (isTomorrow(date)) return 'Demain'
  const dayStr = format(date, 'EEEE d MMMM', { locale: fr })
  return dayStr.charAt(0).toUpperCase() + dayStr.slice(1)
}

export function CalendrierAgendaView({ initialOccurrences, hasMore, paroisse }: CalendrierAgendaViewProps) {
  if (initialOccurrences.length === 0) {
    return <EmptyCalendrier paroisse={paroisse} />
  }

  const grouped = groupOccurrencesByDay(initialOccurrences)

  return (
    <div className="space-y-8">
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

      {hasMore ? <div className="pt-4 flex justify-center">
          <LoadMoreCalendrier
            lastOccurrenceDate={initialOccurrences[initialOccurrences.length - 1]!.dateDebut}
            paroisse={paroisse}
          />
        </div> : null}
    </div>
  )
}
