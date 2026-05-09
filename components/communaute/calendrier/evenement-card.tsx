import { MapPin } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import Link from 'next/link'
import { CATEGORIE_COLORS, CATEGORIE_SPECIALE_COLORS } from '@/lib/calendar/categorie-colors'
import { cn } from '@/lib/utils/cn'

export interface EvenementCardProps {
  id: string
  slug?: string
  titre: string
  dateDebut: Date
  categorie: string
  categorieSpeciale?: string
  lieu?: string
}

export function EvenementCard({ id, slug, titre, dateDebut, categorie, categorieSpeciale, lieu }: EvenementCardProps) {
  const catColors = CATEGORIE_COLORS[categorie] ?? CATEGORIE_COLORS['autre']!
  const specColors = categorieSpeciale ? CATEGORIE_SPECIALE_COLORS[categorieSpeciale] : undefined

  return (
    <Link href={`/communaute/calendrier/${slug || id}`} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl">
      <article
        role="listitem"
        aria-label={`${titre} le ${format(dateDebut, "d MMMM à HH:mm", { locale: fr })}`}
        className="flex flex-col gap-2 p-4 rounded-xl border border-border/50 bg-card hover:shadow-md transition-shadow relative overflow-hidden h-full"
      >
        {/* Time and Badges Row */}
        <div className="flex flex-wrap items-center gap-2">
          <time className="text-sm font-semibold text-foreground/90 whitespace-nowrap">
            {format(dateDebut, 'HH:mm')}
          </time>

          <span
            className={cn(
              'text-[11px] font-medium px-2 py-0.5 rounded-full uppercase tracking-wider',
              catColors.bg,
              catColors.text,
              catColors.dark.bg,
              catColors.dark.text
            )}
          >
            {categorie}
          </span>

          {categorieSpeciale && specColors ? <span
              className={cn(
                'text-[11px] font-medium px-2 py-0.5 rounded-full uppercase tracking-wider',
                specColors.bg,
                specColors.text
              )}
            >
              {categorieSpeciale.replace(/-/g, ' ')}
            </span> : null}
        </div>

        {/* Title */}
        <h3 className="font-semibold text-lg line-clamp-1 leading-snug">
          {titre}
        </h3>

        {/* Location */}
        {lieu ? <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
            <MapPin className="w-4 h-4 shrink-0" />
            <span className="line-clamp-1">{lieu}</span>
          </div> : null}
      </article>
    </Link>
  )
}
