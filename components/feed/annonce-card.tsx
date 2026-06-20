import Image from 'next/image'
import Link from 'next/link'
import { differenceInDays, format, formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { Annonce, Media, Paroisse } from '../../payload-types'

const CATEGORIE_LABELS = {
  annonce: 'Annonce',
  evenement: 'Événement',
  besoin: "Besoin d'aide",
  offre: 'Offre de service',
  urgence: 'Urgence',
} satisfies Record<Annonce['categorie'], string>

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

// Single discreet prayer-reaction glyph + chat (read-only count). Replaces
// the earlier heart + chat + share trio that read as a social-media footer.
export function AnnonceCard({ annonce, priority = false, showParoisse = true }: Props) {
  const photo = resolveMedia(annonce.photo)
  const paroisse = resolveParoisse(annonce.paroisse)
  const categorieLabel = CATEGORIE_LABELS[annonce.categorie]

  // Au-delà de 7 jours le relatif ("il y a 24 jours") fait feed mort :
  // on passe en date absolue courte ("18 mai").
  const dateRelative = annonce.publishedAt
    ? differenceInDays(new Date(), new Date(annonce.publishedAt)) > 7
      ? format(new Date(annonce.publishedAt), 'd MMM', { locale: fr })
      : formatDistanceToNow(new Date(annonce.publishedAt), { addSuffix: true, locale: fr })
    : null

  const imageUrl = photo?.url ?? null
  const imageAlt = photo?.alt ?? annonce.titre
  const href = `/annonces/${annonce.slug ?? String(annonce.id)}`

  // Couleur paroisse pour le dot et le badge
  const paroisseColor = paroisse?.couleur ?? 'var(--c-secondary)'

  return (
    <article
      className="tap"
      style={{
        background: 'var(--c-surface)',
        borderRadius: 'var(--r-3)',
        border: '1px solid var(--c-border)',
        padding: 14,
        marginBottom: 10,
        boxShadow: 'var(--sh-1)',
      }}
    >
      <Link
        href={href}
        aria-label={annonce.titre}
        style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}
      >
        {/* Row: badge type + dot paroisse + meta temps */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: imageUrl ? 10 : 10,
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              padding: '3px 8px',
              borderRadius: 'var(--r-1)',
              background: `color-mix(in srgb, ${paroisseColor} 14%, transparent)`,
              color: paroisseColor,
              letterSpacing: 0.02,
            }}
          >
            {categorieLabel}
          </span>
          {showParoisse && paroisse ? (
            <>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: paroisseColor,
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>{paroisse.nom}</span>
            </>
          ) : null}
          <span style={{ flex: 1 }} />
          {dateRelative ? (
            <time
              dateTime={annonce.publishedAt ?? undefined}
              style={{ fontSize: 11.5, color: 'var(--c-text-faint)', whiteSpace: 'nowrap' }}
            >
              {dateRelative}
            </time>
          ) : null}
        </div>

        {/* Image hero */}
        {imageUrl ? (
          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '16 / 9',
              borderRadius: 'var(--r-3)',
              overflow: 'hidden',
              marginBottom: 12,
            }}
          >
            <Image
              src={imageUrl}
              alt={imageAlt}
              fill
              style={{ objectFit: 'cover' }}
              sizes="(max-width: 600px) 100vw, 50vw"
              priority={priority}
              loading={priority ? 'eager' : 'lazy'}
            />
          </div>
        ) : null}

        {/* Titre Display */}
        <h2
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 18,
            fontWeight: 500,
            lineHeight: 1.25,
            color: 'var(--c-text)',
            marginTop: 0,
          }}
        >
          {annonce.titre}
        </h2>

        {/* Extrait / prelude */}
        {annonce.extrait ? (
          <p
            style={{
              fontSize: 13,
              color: 'var(--c-text-secondary)',
              marginTop: 6,
              lineHeight: 1.45,
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {annonce.extrait}
          </p>
        ) : null}

        {/* Footer compteurs retiré (P1 3e vague) : des zéros placeholder sont
            du bruit — le footer reviendra quand les réactions remonteront de
            vraies données. */}
      </Link>
    </article>
  )
}
