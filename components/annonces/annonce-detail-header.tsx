import Image from 'next/image'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { Media, Paroisse } from '../../payload-types'

type Categorie = 'annonce' | 'evenement' | 'besoin' | 'offre' | 'urgence'

const CATEGORIE_STYLES = {
  annonce: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  evenement: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  besoin: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  offre: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  urgence: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
} satisfies Record<Categorie, string>

interface Props {
  titre: string
  categorie: Categorie
  categorieLabel: string
  paroisse: Paroisse | null
  publishedAt: string | null
  nomAuteur: string
  photo: Media | null
}

export function AnnonceDetailHeader({
  titre,
  categorie,
  categorieLabel,
  paroisse,
  publishedAt,
  nomAuteur,
  photo,
}: Props) {
  const badgeCls = CATEGORIE_STYLES[categorie]
  const dateIso = publishedAt ? format(new Date(publishedAt), 'yyyy-MM-dd') : null
  const dateLabel = publishedAt
    ? format(new Date(publishedAt), 'd MMMM yyyy', { locale: fr })
    : null

  return (
    <header className="mb-8">
      {photo?.url ? (
        <div className="relative mb-6 aspect-video w-full overflow-hidden rounded-xl">
          <Image
            src={photo.url}
            alt={photo.alt}
            fill
            priority
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 768px"
          />
        </div>
      ) : null}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${badgeCls}`}
        >
          {categorieLabel}
        </span>
        {paroisse?.nom ? (
          <span
            className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium"
            style={
              paroisse.couleur
                ? { backgroundColor: `${paroisse.couleur}20`, color: paroisse.couleur }
                : { backgroundColor: 'var(--c-sage-soft)', color: 'var(--c-secondary)' }
            }
          >
            {paroisse.nom}
          </span>
        ) : null}
      </div>

      <h1 className="font-display text-foreground mb-4 text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
        {titre}
      </h1>

      <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-sm">
        {dateIso ? <time dateTime={dateIso}>{dateLabel}</time> : null}
        <span aria-hidden="true">·</span>
        <span>{nomAuteur}</span>
      </div>
    </header>
  )
}
