import Image from 'next/image'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { Annonce, Media, Paroisse } from '../../payload-types'

interface CategorieColor {
  bg: string
  text: string
  label: string
}

const CATEGORIE_COLORS = {
  annonce: {
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    text: 'text-blue-700 dark:text-blue-300',
    label: 'Annonce',
  },
  evenement: {
    bg: 'bg-purple-100 dark:bg-purple-900/30',
    text: 'text-purple-700 dark:text-purple-300',
    label: 'Événement',
  },
  besoin: {
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    text: 'text-amber-700 dark:text-amber-300',
    label: 'Besoin',
  },
  offre: {
    bg: 'bg-green-100 dark:bg-green-900/30',
    text: 'text-green-700 dark:text-green-300',
    label: 'Offre',
  },
  urgence: {
    bg: 'bg-red-100 dark:bg-red-900/30',
    text: 'text-red-700 dark:text-red-300',
    label: 'Urgence',
  },
} satisfies Record<Annonce['categorie'], CategorieColor>

interface Props {
  annonce: Annonce
  priority?: boolean
  showParoisse?: boolean
}

function resolveMedia(photo: Annonce['photo']): Media | null {
  if (!photo || typeof photo === 'number') return null
  return photo
}

function resolveParoisse(paroisse: Annonce['paroisse']): Paroisse | null {
  if (!paroisse || typeof paroisse === 'number') return null
  return paroisse
}

export function AnnonceCard({ annonce, priority = false, showParoisse = true }: Props) {
  const photo = resolveMedia(annonce.photo)
  const paroisse = resolveParoisse(annonce.paroisse)
  const categorie = CATEGORIE_COLORS[annonce.categorie]

  const dateRelative = annonce.publishedAt
    ? formatDistanceToNow(new Date(annonce.publishedAt), { addSuffix: true, locale: fr })
    : null

  const imageUrl = photo?.url ?? null
  const imageAlt = photo?.alt ?? annonce.titre
  const href = `/annonces/${annonce.slug ?? String(annonce.id)}`

  return (
    <article className="group border-border bg-card flex flex-col overflow-hidden rounded-xl border shadow-sm transition-shadow hover:shadow-md">
      <Link
        href={href}
        className="focus-visible:ring-ring flex flex-1 flex-col focus:outline-none focus-visible:ring-2"
        aria-label={annonce.titre}
      >
        {imageUrl ? (
          <div className="relative aspect-video w-full overflow-hidden">
            <Image
              src={imageUrl}
              alt={imageAlt}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              priority={priority}
              loading={priority ? 'eager' : 'lazy'}
            />
          </div>
        ) : null}

        <div className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${categorie.bg} ${categorie.text}`}
            >
              {categorie.label}
            </span>
            {showParoisse && paroisse ? (
              <span
                className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                style={
                  paroisse.couleur
                    ? { backgroundColor: `${paroisse.couleur}20`, color: paroisse.couleur }
                    : undefined
                }
              >
                {paroisse.nom}
              </span>
            ) : null}
          </div>

          <h2 className="font-display text-card-foreground line-clamp-2 text-lg leading-snug font-semibold">
            {annonce.titre}
          </h2>

          {annonce.extrait ? (
            <p className="text-muted-foreground line-clamp-3 flex-1 text-sm leading-relaxed">
              {annonce.extrait}
            </p>
          ) : null}

          <div className="text-muted-foreground mt-auto flex items-center justify-between pt-2 text-xs">
            {dateRelative ? (
              <time dateTime={annonce.publishedAt ?? undefined}>{dateRelative}</time>
            ) : null}
            <div className="flex items-center gap-3">
              <span>
                <span aria-hidden="true">❤</span>
                <span className="sr-only">réactions : </span>
                {' 0'}
              </span>
              <span>
                <span aria-hidden="true">💬</span>
                <span className="sr-only">commentaires : </span>
                {' 0'}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </article>
  )
}
