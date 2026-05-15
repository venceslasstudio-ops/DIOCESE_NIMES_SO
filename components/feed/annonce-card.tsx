import Image from 'next/image'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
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

// SVG inline icons — pas de dépendance externe, cohérents avec le canvas
const HeartIcon = () => (
  <svg
    aria-hidden="true"
    width={14}
    height={14}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />
  </svg>
)

const ChatIcon = () => (
  <svg
    aria-hidden="true"
    width={14}
    height={14}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 12a8 8 0 0 1-12 7l-5 1 1.5-4.5A8 8 0 1 1 21 12z" />
  </svg>
)

const ShareIcon = () => (
  <svg
    aria-hidden="true"
    width={14}
    height={14}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="6" r="3" />
    <circle cx="18" cy="18" r="3" />
    <path d="m9 11 6-3.5M9 13l6 3.5" />
  </svg>
)

export function AnnonceCard({ annonce, priority = false, showParoisse = true }: Props) {
  const photo = resolveMedia(annonce.photo)
  const paroisse = resolveParoisse(annonce.paroisse)
  const categorieLabel = CATEGORIE_LABELS[annonce.categorie]

  const dateRelative = annonce.publishedAt
    ? formatDistanceToNow(new Date(annonce.publishedAt), { addSuffix: true, locale: fr })
    : null

  const imageUrl = photo?.url ?? null
  const imageAlt = photo?.alt ?? annonce.titre
  const href = `/annonces/${annonce.slug ?? String(annonce.id)}`

  // Couleur paroisse pour le dot et le badge
  const paroisseColor = paroisse?.couleur ?? 'var(--c-secondary)'

  return (
    <article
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
              height: 132,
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

        {/* Footer: réactions + commentaires + share */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            marginTop: 12,
            fontSize: 12,
            color: 'var(--c-text-muted)',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <HeartIcon />
            <span className="sr-only">réactions : </span>0
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <ChatIcon />
            <span className="sr-only">commentaires : </span>0
          </span>
          <span style={{ flex: 1 }} />
          <ShareIcon />
        </div>
      </Link>
    </article>
  )
}
