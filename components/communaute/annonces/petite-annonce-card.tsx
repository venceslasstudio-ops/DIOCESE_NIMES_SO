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

const CATEGORIE_COLORS: Record<string, string> = {
  don: 'var(--c-diocese-green)',
  vente: 'var(--c-bleu)',
  recherche: 'var(--c-or)',
  service: 'var(--c-violet)',
  covoiturage: 'var(--c-tertiary)',
  'colocation-temporaire': 'var(--c-rose)',
  'aide-bricolage': 'var(--c-diocese-orange)',
  autre: 'var(--c-text-muted)',
}

const CATEGORIE_LABELS: Record<string, string> = {
  don: 'DON',
  vente: 'VENTE',
  recherche: 'RECHERCHE',
  service: 'SERVICE',
  covoiturage: 'COVOIT',
  'colocation-temporaire': 'COLOC',
  'aide-bricolage': 'BRICOLAGE',
  autre: 'AUTRE',
}

function resolveParoisse(paroisse: unknown): Paroisse | null {
  if (!paroisse || typeof paroisse === 'number') return null
  return paroisse as Paroisse
}

export function PetiteAnnonceCard({ annonce, priority = false, showParoisse = true }: Props) {
  const imageUrl =
    typeof annonce.image === 'string' && annonce.image.length > 0 ? annonce.image : null
  const paroisse = resolveParoisse(annonce.paroisse)

  const catColor = CATEGORIE_COLORS[annonce.categorie] ?? 'var(--c-text-muted)'
  const catLabel = CATEGORIE_LABELS[annonce.categorie] ?? annonce.categorie.toUpperCase()

  const dateRelative = annonce.datePublication
    ? formatDistanceToNow(new Date(annonce.datePublication), { addSuffix: true, locale: fr })
    : null

  const href = `/communaute/annonces/${annonce.slug ?? String(annonce.id)}`

  const prixLabel =
    annonce.prix === 0 ? 'Gratuit' : annonce.prix != null ? `${annonce.prix} €` : null

  return (
    <Link
      href={href}
      style={{ textDecoration: 'none', display: 'block' }}
      aria-label={annonce.titre}
    >
      <article
        className="tap"
        style={{
          background: 'var(--c-surface)',
          borderRadius: 'var(--r-3)',
          border: '1px solid var(--c-border)',
          boxShadow: 'var(--sh-1)',
          padding: 12,
          marginBottom: 10,
          display: 'flex',
          gap: 12,
        }}
      >
        {/* Image */}
        <div
          style={{
            width: 90,
            height: 90,
            borderRadius: 'var(--r-2)',
            flexShrink: 0,
            overflow: 'hidden',
            background: imageUrl
              ? 'transparent'
              : `color-mix(in srgb, ${catColor} 12%, var(--c-neutral-100))`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={annonce.titre}
              width={90}
              height={90}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              priority={priority}
              loading={priority ? 'eager' : 'lazy'}
            />
          ) : (
            <svg
              width={28}
              height={28}
              viewBox="0 0 24 24"
              fill="none"
              stroke={catColor}
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="8.5" cy="10" r="1.5" />
              <path d="m3 17 5-5 4 4 3-3 6 6" />
            </svg>
          )}
        </div>

        {/* Content */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Category badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span
              style={{
                background: `color-mix(in srgb, ${catColor} 14%, transparent)`,
                color: catColor,
                padding: '1px 6px',
                borderRadius: 'var(--r-pill)',
                fontSize: 9.5,
                fontWeight: 600,
                textTransform: 'uppercase' as const,
                letterSpacing: 0.04,
              }}
            >
              {catLabel}
            </span>
            {showParoisse && paroisse?.couleur ? (
              <span
                style={{
                  background: `color-mix(in srgb, ${paroisse.couleur} 14%, transparent)`,
                  color: paroisse.couleur,
                  padding: '1px 6px',
                  borderRadius: 'var(--r-pill)',
                  fontSize: 9.5,
                  fontWeight: 600,
                }}
              >
                {paroisse.nom}
              </span>
            ) : null}
          </div>

          {/* Title */}
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 600,
              lineHeight: 1.25,
              marginTop: 5,
              color: 'var(--c-text)',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical' as const,
              overflow: 'hidden',
            }}
          >
            {annonce.titre}
          </div>

          {/* Meta */}
          <div
            style={{
              fontSize: 11,
              color: 'var(--c-text-muted)',
              marginTop: 'auto',
            }}
          >
            {showParoisse && paroisse
              ? `${paroisse.nom} · ${dateRelative ?? ''}`
              : (dateRelative ?? '')}
          </div>

          {/* Prix */}
          {prixLabel ? (
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: 'var(--c-text)',
                marginTop: 4,
              }}
            >
              {prixLabel}
            </div>
          ) : null}
        </div>
      </article>
    </Link>
  )
}
