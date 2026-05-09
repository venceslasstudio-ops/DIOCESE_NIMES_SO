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

export function EvenementCard({
  id,
  slug,
  titre,
  dateDebut,
  categorie,
  categorieSpeciale,
  lieu,
}: EvenementCardProps) {
  const fallbackColors = {
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    dark: { bg: 'dark:bg-slate-700', text: 'dark:text-slate-200' },
  }
  const catColors = CATEGORIE_COLORS[categorie] ?? CATEGORIE_COLORS.autre ?? fallbackColors
  const specColors = categorieSpeciale
    ? (CATEGORIE_SPECIALE_COLORS as Record<string, { bg: string; text: string }>)[categorieSpeciale]
    : undefined

  return (
    <Link
      href={`/communaute/calendrier/${slug ?? id}`}
      className="focus-visible:ring-primary block rounded-xl focus-visible:ring-2 focus-visible:outline-none"
    >
      <article
        role="listitem"
        aria-label={`${titre} le ${format(dateDebut, 'd MMMM à HH:mm', { locale: fr })}`}
        className="border-border/50 bg-card relative flex h-full flex-col gap-2 overflow-hidden rounded-xl border p-4 transition-shadow hover:shadow-md"
      >
        {/* Time and Badges Row */}
        <div className="flex flex-wrap items-center gap-2">
          <time className="text-foreground/90 text-sm font-semibold whitespace-nowrap">
            {format(dateDebut, 'HH:mm')}
          </time>

          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[11px] font-medium tracking-wider uppercase',
              catColors.bg,
              catColors.text,
              catColors.dark.bg,
              catColors.dark.text,
            )}
          >
            {categorie}
          </span>

          {categorieSpeciale && specColors ? (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[11px] font-medium tracking-wider uppercase',
                specColors.bg,
                specColors.text,
              )}
            >
              {categorieSpeciale.replace(/-/g, ' ')}
            </span>
          ) : null}
        </div>

        {/* Title */}
        <h3 className="line-clamp-1 text-lg leading-snug font-semibold">{titre}</h3>

        {/* Location */}
        {lieu ? (
          <div className="text-muted-foreground mt-1 flex items-center gap-1.5 text-sm">
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="line-clamp-1">{lieu}</span>
          </div>
        ) : null}
      </article>
    </Link>
  )
}
