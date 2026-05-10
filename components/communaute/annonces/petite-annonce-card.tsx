import Image from 'next/image'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'

import type { Paroisse, PetitesAnnonce } from '../../../payload-types'

interface Props {
  annonce: PetitesAnnonce
  priority?: boolean
  showParoisse?: boolean
}

interface CategorieStyle {
  bg: string
  text: string
  label: string
}

const CATEGORIE_STYLES: Record<string, CategorieStyle> = {
  don: {
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    text: 'text-emerald-700 dark:text-emerald-300',
    label: 'Don',
  },
  vente: {
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    text: 'text-blue-700 dark:text-blue-300',
    label: 'Vente',
  },
  recherche: {
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    text: 'text-amber-700 dark:text-amber-300',
    label: 'Recherche',
  },
  service: {
    bg: 'bg-purple-100 dark:bg-purple-900/30',
    text: 'text-purple-700 dark:text-purple-300',
    label: 'Service',
  },
  covoiturage: {
    bg: 'bg-cyan-100 dark:bg-cyan-900/30',
    text: 'text-cyan-700 dark:text-cyan-300',
    label: 'Covoiturage',
  },
  'colocation-temporaire': {
    bg: 'bg-pink-100 dark:bg-pink-900/30',
    text: 'text-pink-700 dark:text-pink-300',
    label: 'Coloc.',
  },
  'aide-bricolage': {
    bg: 'bg-orange-100 dark:bg-orange-900/30',
    text: 'text-orange-700 dark:text-orange-300',
    label: 'Bricolage',
  },
  autre: {
    bg: 'bg-gray-100 dark:bg-gray-800',
    text: 'text-gray-700 dark:text-gray-300',
    label: 'Autre',
  },
}

function resolveParoisse(paroisse: unknown): Paroisse | null {
  if (!paroisse || typeof paroisse === 'number') return null
  return paroisse as Paroisse
}

export function PetiteAnnonceCard({ annonce, priority = false, showParoisse = true }: Props) {
  const imageUrl =
    typeof annonce.image === 'string' && annonce.image.length > 0 ? annonce.image : null
  const paroisse = resolveParoisse(annonce.paroisse)
  const categorie: CategorieStyle =
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    (CATEGORIE_STYLES[annonce.categorie] ?? CATEGORIE_STYLES.autre)!

  const dateRelative = annonce.datePublication
    ? formatDistanceToNow(new Date(annonce.datePublication), { addSuffix: true, locale: fr })
    : null

  const imageAlt = annonce.titre
  const href = `/communaute/annonces/${annonce.slug ?? String(annonce.id)}`

  const prixLabel =
    annonce.prix === 0
      ? 'Gratuit'
      : annonce.prix != null
        ? // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
          `${annonce.prix} €`
        : 'Prix à convenir'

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
          <div className="flex flex-wrap items-center gap-2">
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

          <p className="text-muted-foreground line-clamp-2 flex-1 text-sm leading-relaxed">
            {annonce.description}
          </p>

          <div className="text-muted-foreground mt-auto flex items-center justify-between pt-2 text-xs">
            <span className="text-foreground font-medium">{prixLabel}</span>
            {dateRelative ? (
              <time dateTime={String(annonce.datePublication)}>{dateRelative}</time>
            ) : null}
          </div>
        </div>
      </Link>
    </article>
  )
}
