import { differenceInDays } from 'date-fns'
import {
  getCurrentLiturgicalSeason,
  getLiturgicalSeasons,
  getLiturgicalYear,
} from '@/lib/utils/liturgical-calendar'
import { cn } from '@/lib/utils/cn'

export interface CalendrierLiturgiqueProps {
  /**
   * Permet d'injecter une date spécifique (utile pour les tests)
   * Par défaut: new Date()
   */
  date?: Date
  className?: string
}

export function CalendrierLiturgique({ date = new Date(), className }: CalendrierLiturgiqueProps) {
  const currentSeason = getCurrentLiturgicalSeason(date)
  const liturgicalYear = getLiturgicalYear(date)
  const seasons = getLiturgicalSeasons(liturgicalYear)

  const firstSeason = seasons[0]
  const lastSeason = seasons[seasons.length - 1]

  if (seasons.length === 0 || !firstSeason || !lastSeason) return null

  const yearStart = firstSeason.start
  const yearEnd = lastSeason.end
  const yearDuration = differenceInDays(yearEnd, yearStart) + 1 // +1 pour inclure le dernier jour

  // Calculer la position du marqueur "Aujourd'hui"
  const daysSinceStart = differenceInDays(date, yearStart)
  const todayPercentage = Math.max(0, Math.min(100, (daysSinceStart / yearDuration) * 100))

  return (
    <div
      className={cn('flex w-full flex-col gap-2', className)}
      role="region"
      aria-label={`Calendrier liturgique: ${currentSeason.name}`}
    >
      <div className="text-text-secondary flex items-end justify-between text-sm">
        <span className="text-text-primary font-semibold">{currentSeason.name}</span>
        <span className="text-xs opacity-80" aria-hidden="true">
          Année liturgique {liturgicalYear}
        </span>
      </div>

      {/* Barre de progression */}
      <div className="bg-surface border-border/20 relative flex h-4 w-full overflow-hidden rounded-full border shadow-inner">
        {seasons.map((season, index) => {
          const seasonDuration = differenceInDays(season.end, season.start) + 1
          const percentage = (seasonDuration / yearDuration) * 100

          return (
            <div
              key={`${season.season}-${String(index)}`}
              className={cn('h-full transition-all', season.colorClass)}
              style={{ width: `${percentage.toFixed(2)}%` }}
              title={season.name}
              aria-hidden="true"
            />
          )
        })}

        {/* Marqueur Aujourd'hui */}
        <div
          className="bg-text-primary absolute top-0 bottom-0 z-10 -ml-[2px] w-1 shadow-sm"
          style={{ left: `${todayPercentage.toFixed(2)}%` }}
          aria-hidden="true"
        >
          <div className="bg-text-primary absolute -top-1 -left-[3px] h-2 w-2 rounded-full" />
        </div>
      </div>
    </div>
  )
}
