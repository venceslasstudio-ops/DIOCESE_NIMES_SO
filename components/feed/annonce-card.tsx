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

// Single discreet prayer-reaction glyph + chat (read-only count). Replaces
// the earlier heart + chat + share trio that read as a social-media footer.
const PrayIcon = () => (
  <svg
    aria-hidden="true"
    width={13}
    height={13}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M7 14V6a2 2 0 0 1 4 0v8" />
    <path d="M17 14V6a2 2 0 0 0-4 0v8" />
    <path d="M5 14h14a2 2 0 0 1 2 2v2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-2a2 2 0 0 1 2-2z" />
  </svg>
)

const ChatIcon = () => (
  <svg
    aria-hidden="true"
    width={13}
    height={13}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 12a8 8 0 0 1-12 7l-5 1 1.5-4.5A8 8 0 1 1 21 12z" />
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

        {/* Footer: prière + commentaires (discreet, no share). Counts are
            placeholder zeroes until reactions wire up; the section is intentionally
            quiet so the feed reads as a noticeboard, not a timeline. */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            marginTop: 10,
            fontSize: 11.5,
            color: 'var(--c-text-faint)',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <PrayIcon />
            <span className="sr-only">prières : </span>0
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <ChatIcon />
            <span className="sr-only">commentaires : </span>0
          </span>
        </div>
      </Link>
    </article>
  )
}
