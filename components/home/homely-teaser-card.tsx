import Image from 'next/image'
import Link from 'next/link'
import type { Homelie, Media } from '../../payload-types'

interface Props {
  homelie: Homelie
}

function resolveMedia(audio: Homelie['audio']): Media | null {
  if (!audio || typeof audio === 'number') return null
  return audio
}

function resolveParoisse(paroisse: Homelie['paroisse']) {
  if (!paroisse || typeof paroisse === 'number') return null
  return paroisse
}

export function HomelyTeaserCard({ homelie }: Props) {
  const media = resolveMedia(homelie.audio)
  const paroisse = resolveParoisse(homelie.paroisse)
  const href = `/prier/homelies/${homelie.slug ?? String(homelie.id)}`

  return (
    <article className="group border-border bg-card flex flex-row overflow-hidden rounded-xl border shadow-sm transition-shadow hover:shadow-md">
      <div className="bg-muted relative aspect-square w-20 shrink-0 overflow-hidden">
        {media?.url ? (
          <Image
            src={media.url}
            alt={`${homelie.titre} — ${homelie.pretre}`}
            fill
            className="object-cover"
            sizes="80px"
          />
        ) : (
          <div className="text-muted-foreground flex h-full w-full items-center justify-center">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M9 18V5l12-2v13M9 18c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zM21 16c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2z" />
            </svg>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-center gap-1 p-4">
        <h3 className="font-display text-card-foreground line-clamp-2 text-base leading-snug font-semibold">
          <Link
            href={href}
            className="focus-visible:ring-ring focus:outline-none focus-visible:ring-2"
          >
            {homelie.titre}
          </Link>
        </h3>

        <p className="text-muted-foreground text-sm">{homelie.pretre}</p>

        {paroisse ? (
          <span
            className="inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-medium"
            style={
              paroisse.couleur
                ? { backgroundColor: `${paroisse.couleur}20`, color: paroisse.couleur }
                : undefined
            }
          >
            {paroisse.nom}
          </span>
        ) : null}

        <div className="text-muted-foreground mt-1 flex items-center gap-2 text-xs">
          <Link
            href={href}
            className="text-primary ml-auto font-medium underline-offset-2 hover:underline"
            aria-label={`Écouter ${homelie.titre}`}
          >
            Écouter →
          </Link>
        </div>
      </div>
    </article>
  )
}
