import Image from 'next/image'
import Link from 'next/link'
import type { Groupe, Paroisse } from '../../../payload-types'

const CATEGORIE_LABELS: Record<string, string> = {
  chorale: 'Chorale',
  catechese: 'Catéchèse',
  scouts: 'Scouts',
  eap: 'EAP',
  'equipes-notre-dame': 'Équipes Notre-Dame',
  'saint-vincent': 'Saint-Vincent-de-Paul',
  jeunes: 'Jeunes',
  seniors: 'Seniors',
  service: 'Service',
  liturgie: 'Liturgie',
  autre: 'Autre',
}

interface Props {
  groupe: Groupe
  showParoisse?: boolean
  priority?: boolean
}

function resolveParoisse(p: Groupe['paroisse']): Paroisse | null {
  if (!p || typeof p === 'number') return null
  return p
}

function resolveMedia(m: Groupe['image']): { url?: string | null } | null {
  if (!m || typeof m === 'number') return null
  return m
}

/** Image placeholder — canvas ImgPlaceholder style */
function ImgPlaceholder({ label }: { label: string }) {
  return (
    <div
      style={{
        height: 84,
        width: '100%',
        background:
          'repeating-linear-gradient(135deg, var(--c-neutral-100), var(--c-neutral-100) 8px, transparent 8px, transparent 16px), var(--c-neutral-100)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <span
        style={{
          fontFamily: 'var(--ff-mono)',
          fontSize: 10.5,
          color: 'var(--c-text-muted)',
          textTransform: 'uppercase' as const,
          letterSpacing: '0.08em',
          background: 'rgba(255,255,255,0.85)',
          padding: '3px 8px',
          borderRadius: 4,
        }}
      >
        {label}
      </span>
    </div>
  )
}

export function GroupeCard({ groupe, showParoisse = true, priority = false }: Props) {
  const paroisse = resolveParoisse(groupe.paroisse)
  const image = resolveMedia(groupe.image)
  const hasImage = !!image?.url
  const catLabel = CATEGORIE_LABELS[groupe.categorieGroupe] ?? groupe.categorieGroupe
  const paroisseNom = paroisse?.nomCourt ?? paroisse?.nom ?? ''
  const paroisseCouleur = paroisse?.couleur ?? 'var(--c-secondary)'

  return (
    <article
      style={{
        background: 'var(--c-surface)',
        borderRadius: 'var(--r-3)',
        border: '1px solid var(--c-border)',
        overflow: 'hidden',
      }}
    >
      <Link href={`/communaute/groupes/${groupe.slug ?? ''}`} aria-label={groupe.nom}>
        {/* Image header 84px */}
        {hasImage && image.url ? (
          <div style={{ position: 'relative', height: 84, overflow: 'hidden' }}>
            <Image
              src={image.url}
              alt={groupe.nom}
              fill
              className="object-cover"
              priority={priority}
              sizes="(max-width: 768px) 50vw, 33vw"
            />
          </div>
        ) : (
          <ImgPlaceholder label={catLabel.toLowerCase()} />
        )}

        {/* Card body — padding 12 */}
        <div style={{ padding: 12 }}>
          {/* Row: badge catégorie + dot paroisse */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                background: `color-mix(in srgb, ${paroisseCouleur} 14%, transparent)`,
                color: paroisseCouleur,
                padding: '2px 6px',
                fontSize: 11,
                fontWeight: 500,
                borderRadius: 'var(--r-pill)',
              }}
            >
              {catLabel}
            </span>
            {showParoisse && paroisse ? (
              <span
                style={{
                  display: 'inline-block',
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: paroisseCouleur,
                  flexShrink: 0,
                }}
              />
            ) : null}
          </div>

          {/* Nom — Playfair 15/500 */}
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 15,
              fontWeight: 500,
              marginTop: 6,
              lineHeight: 1.2,
              color: 'var(--c-text)',
            }}
          >
            {groupe.nom}
          </div>

          {/* Paroisse line 11/text-muted */}
          {showParoisse && paroisseNom ? (
            <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 3 }}>
              {paroisseNom}
            </div>
          ) : null}
        </div>
      </Link>
    </article>
  )
}
