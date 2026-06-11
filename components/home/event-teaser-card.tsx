import Link from 'next/link'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { Evenement } from '../../payload-types'
import { LITURGICAL_SEASON_COLORS } from '../../lib/liturgique/get-current-season'

interface Props {
  event: Evenement
}

function resolveColor(categorie: Evenement['categorie']): string {
  switch (categorie) {
    case 'messe':
      return LITURGICAL_SEASON_COLORS['temps-ordinaire']
    case 'adoration':
      return '#7b5ea7'
    case 'catechese':
      return '#3b82f6'
    case 'concert':
      return '#c0392b'
    default:
      return 'var(--c-text-faint)'
  }
}

export function EventTeaserCard({ event }: Props) {
  const dateObj = new Date(event.dateDebut)
  const dayNum = format(dateObj, 'd', { locale: fr })
  const monthShort = format(dateObj, 'MMM', { locale: fr }).replace('.', '')
  const timeStr = format(dateObj, 'HH:mm', { locale: fr })

  const color = resolveColor(event.categorie)
  const href = `/communaute/calendrier?event=${event.slug ?? String(event.id)}`

  return (
    <article className="group border-border bg-card flex flex-row overflow-hidden rounded-xl border shadow-sm transition-shadow hover:shadow-md">
      <div
        className="flex w-20 shrink-0 flex-col items-center justify-center text-white"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      >
        <span className="text-2xl leading-none font-bold">{dayNum}</span>
        <span className="text-xs font-medium uppercase">{monthShort}</span>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-1 p-4">
        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium text-white"
            style={{ backgroundColor: color }}
          >
            {event.categorie}
          </span>
          {event.inscriptionActive ? (
            <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-300">
              Inscriptions ouvertes
            </span>
          ) : null}
        </div>

        <h3 className="font-display text-card-foreground line-clamp-2 text-base leading-snug font-semibold">
          <Link
            href={href}
            className="focus-visible:ring-ring focus:outline-none focus-visible:ring-2"
          >
            {event.titre}
          </Link>
        </h3>

        {event.lieu ? <p className="text-muted-foreground text-sm">{event.lieu}</p> : null}

        <div className="text-muted-foreground mt-1 flex items-center gap-2 text-xs">
          <time dateTime={event.dateDebut}>{timeStr}</time>
          {event.inscriptionActive ? (
            <Link
              href={href}
              className="text-primary ml-auto font-medium underline-offset-2 hover:underline"
            >
              S&apos;inscrire →
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  )
}
