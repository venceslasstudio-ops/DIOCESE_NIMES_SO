import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'

import { getGroupeBySlug } from '../../../../../lib/groupes/get-groupe'
import { getCurrentUser } from '../../../../../lib/auth/getCurrentUser'
import { LexicalContent } from '../../../../../components/annonces/lexical-content'
import { getPayload } from '../../../../../lib/payload/getPayloadHMR'
import { RejoindreButton } from '../../../../../components/communaute/groupes/rejoindre-button'
import type { Groupe, Media, Paroisse } from '../../../../../payload-types'
import { buildPageMetadata } from '../../../../../lib/seo/build-page-metadata'
import { buildBreadcrumb } from '../../../../../lib/seo/schema/build-breadcrumb'
import { JsonLd } from '../../../../../components/seo/json-ld'

export const revalidate = 3600
export const dynamicParams = true

import { getEnv } from '../../../../../lib/env'
import { paroisseColor } from '../../../../../lib/paroisses/colors'

export const dynamic = 'force-dynamic'
const APP_URL = getEnv().NEXT_PUBLIC_SITE_URL

interface Props {
  params: Promise<{ slug: string }>
}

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

function resolveParoisse(p: Groupe['paroisse']): Paroisse | null {
  if (!p || typeof p === 'number') return null
  return p
}

function resolveMedia(m: Groupe['image']): Media | null {
  if (!m || typeof m === 'number') return null
  return m
}

export async function generateStaticParams() {
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'groupes',
    where: { statut: { equals: 'published' }, actif: { equals: true } },
    select: { slug: true },
    limit: 500,
    overrideAccess: false,
  })
  return docs.map((g) => ({ slug: g.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const groupe = await getGroupeBySlug(slug)

  if (!groupe) {
    return { title: 'Groupe introuvable — Paroisses Nîmes Sud-Ouest' }
  }

  const paroisse = resolveParoisse(groupe.paroisse)
  const image = resolveMedia(groupe.image)
  const ogImage = image?.url ?? null

  return buildPageMetadata({
    title: `${groupe.nom} — Groupes & Mouvements`,
    description: `Découvrez ${groupe.nom}, un groupe de la paroisse ${paroisse?.nom ?? 'de Nîmes Sud-Ouest'}.`,
    canonical: `/communaute/groupes/${slug}`,
    image: ogImage,
    imageAlt: groupe.nom,
    type: 'article',
    siteName: 'Paroisses Nîmes Sud-Ouest',
    locale: 'fr_FR',
  })
}

export default async function GroupeDetailPage({ params }: Props) {
  const { slug } = await params
  const groupe = await getGroupeBySlug(slug)

  if (!groupe) notFound()

  const paroisse = resolveParoisse(groupe.paroisse)
  const image = resolveMedia(groupe.image)
  const currentUser = await getCurrentUser()

  const canEdit = currentUser !== null && ['pretre', 'super-admin'].includes(currentUser.role)

  const canSeeContact =
    currentUser !== null &&
    ['utilisateur-verifie', 'contributeur', 'moderateur', 'pretre', 'super-admin'].includes(
      currentUser.role,
    )

  const hasEmail = !!groupe.responsable.email
  const canonicalUrl = `${APP_URL}/communaute/groupes/${slug}`
  const paroisseCouleur = paroisseColor(paroisse?.slug) ?? 'var(--c-secondary)'
  const paroisseNom = paroisse?.nomCourt ?? paroisse?.nom ?? 'Ensemble'
  const catLabel = CATEGORIE_LABELS[groupe.categorieGroupe] ?? groupe.categorieGroupe
  const docsLength = groupe.documents?.length ?? 0

  const breadcrumbLd = buildBreadcrumb([
    { name: 'Accueil', item: APP_URL },
    { name: 'Communauté', item: `${APP_URL}/communaute` },
    { name: 'Groupes & Mouvements', item: `${APP_URL}/communaute/groupes` },
    { name: groupe.nom, item: canonicalUrl },
  ])

  return (
    <>
      <JsonLd data={breadcrumbLd} />

      {/* AppBar — back + kebab (admin only) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 12px 12px',
          minHeight: 48,
        }}
      >
        <Link
          href="/communaute/groupes"
          aria-label="Retour aux groupes"
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--c-text)',
            flexShrink: 0,
            textDecoration: 'none',
          }}
        >
          <svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 6-6 6 6 6" />
          </svg>
        </Link>
        <div style={{ flex: 1 }} />
        {canEdit ? (
          <Link
            href={`/communaute/groupes/${slug}/modifier`}
            aria-label="Modifier ce groupe"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--c-text-muted)',
              textDecoration: 'none',
            }}
          >
            <svg
              width={20}
              height={20}
              viewBox="0 0 24 24"
              fill="currentColor"
              stroke="none"
              aria-hidden="true"
            >
              <circle cx="12" cy="5" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="12" cy="19" r="1.5" />
            </svg>
          </Link>
        ) : null}
      </div>

      <div style={{ paddingBottom: 32 }}>
        {/* Image hero 180px */}
        <div style={{ padding: '0 16px' }}>
          {image?.url ? (
            <div
              style={{
                position: 'relative',
                height: 180,
                borderRadius: 'var(--r-4)',
                overflow: 'hidden',
              }}
            >
              <Image
                src={image.url}
                alt={groupe.nom}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 768px) 100vw, 700px"
              />
            </div>
          ) : (
            <div
              style={{
                height: 180,
                borderRadius: 'var(--r-4)',
                background:
                  'repeating-linear-gradient(135deg, var(--c-neutral-100), var(--c-neutral-100) 8px, transparent 8px, transparent 16px), var(--c-neutral-100)',
                border: '1px solid var(--c-border)',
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
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  background: 'rgba(255,255,255,0.85)',
                  padding: '3px 8px',
                  borderRadius: 4,
                }}
              >
                {catLabel.toLowerCase()}
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div style={{ padding: '14px 20px 0' }}>
          {/* Badge catégorie */}
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              background: `color-mix(in srgb, ${paroisseCouleur} 14%, transparent)`,
              color: paroisseCouleur,
              padding: '2px 8px',
              borderRadius: 'var(--r-pill)',
              fontSize: 11,
              fontWeight: 500,
            }}
          >
            {catLabel}
          </span>

          {/* Nom — Display 24 */}
          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 24,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: 'var(--c-text)',
              margin: 0,
              marginTop: 10,
            }}
          >
            {groupe.nom}
          </h1>

          {/* Paroisse row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginTop: 6,
              fontSize: 12.5,
              color: 'var(--c-text-muted)',
            }}
          >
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
            {paroisseNom}
          </div>

          {/* Description */}
          {groupe.description ? (
            <div
              style={{
                fontSize: 14,
                color: 'var(--c-text-secondary)',
                marginTop: 16,
                lineHeight: 1.6,
              }}
            >
              <LexicalContent data={groupe.description} />
            </div>
          ) : null}

          {/* Card Responsable */}
          {groupe.responsable.nom ? (
            <div
              style={{
                marginTop: 16,
                padding: 14,
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 'var(--r-3)',
              }}
            >
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--c-text-muted)',
                  marginBottom: 8,
                }}
              >
                Responsable
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {/* Avatar initiales */}
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: '50%',
                    background: paroisseCouleur,
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 16,
                    fontWeight: 600,
                    flexShrink: 0,
                    letterSpacing: 0.4,
                  }}
                >
                  {groupe.responsable.nom
                    .split(' ')
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--c-text)' }}>
                    {groupe.responsable.nom}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>
                    {groupe.responsable.telephone ?? 'Responsable'}
                  </div>
                </div>
                {/* Mail button */}
                {canSeeContact && hasEmail ? (
                  <a
                    href={`mailto:${groupe.responsable.email ?? ''}`}
                    aria-label={`Envoyer un email à ${groupe.responsable.nom}`}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      border: '1px solid var(--c-border)',
                      background: 'var(--c-surface)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      color: 'var(--c-secondary)',
                      textDecoration: 'none',
                    }}
                  >
                    <svg
                      width={16}
                      height={16}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                  </a>
                ) : null}
              </div>
              {!canSeeContact ? (
                <p style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 8 }}>
                  <Link href="/connexion" style={{ color: 'var(--c-secondary)' }}>
                    Connectez-vous
                  </Link>{' '}
                  pour voir les coordonnées.
                </p>
              ) : null}
            </div>
          ) : null}

          {/* Documents */}
          {groupe.documents && docsLength > 0 ? (
            <div
              style={{
                marginTop: 10,
                padding: 14,
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 'var(--r-3)',
              }}
            >
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--c-text-muted)',
                  marginBottom: 10,
                }}
              >
                Documents
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {groupe.documents.map((doc, i) => {
                  const fichier = typeof doc.fichier === 'number' ? null : doc.fichier
                  return (
                    <li
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 0',
                        borderBottom: i < docsLength - 1 ? '1px solid var(--c-divider)' : 'none',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--c-text)' }}>
                          {doc.titre}
                        </div>
                        {fichier?.filename ? (
                          <div style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>
                            {fichier.filename}
                          </div>
                        ) : null}
                      </div>
                      {fichier?.url ? (
                        <a
                          href={fichier.url}
                          download
                          style={{
                            background: 'var(--c-secondary)',
                            color: '#fff',
                            borderRadius: 'var(--r-2)',
                            padding: '4px 10px',
                            fontSize: 12,
                            fontWeight: 500,
                            textDecoration: 'none',
                            flexShrink: 0,
                          }}
                        >
                          Télécharger
                        </a>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : null}

          {/* Bouton Rejoindre — btn primary block */}
          {canSeeContact && hasEmail ? (
            <div style={{ marginTop: 16 }}>
              <RejoindreButton email={groupe.responsable.email ?? ''} slug={groupe.slug ?? ''} />
            </div>
          ) : !currentUser ? (
            <div style={{ marginTop: 16 }}>
              <Link
                href="/connexion"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  background: 'var(--c-secondary)',
                  color: '#fff',
                  borderRadius: 'var(--r-3)',
                  padding: '12px 20px',
                  fontSize: 14,
                  fontWeight: 600,
                  textDecoration: 'none',
                  width: '100%',
                }}
              >
                <svg
                  width={16}
                  height={16}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
                Se connecter pour rejoindre
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </>
  )
}
