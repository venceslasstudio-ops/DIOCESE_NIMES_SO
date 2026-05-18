import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'

import { getAnnonceBySlug } from '../../../../lib/annonces/get-annonce'
import { ReactionsSection } from '../../../../components/annonces/reactions-section'
import { CommentsSection } from '../../../../components/annonces/comments-section'
import { SignalementWrapper } from '../../../../components/moderation/signalement-wrapper'
import { AnnonceCard } from '../../../../components/feed/annonce-card'
import { LexicalContent } from '../../../../components/annonces/lexical-content'
import { AnnonceDetailAppBar } from '../../../../components/annonces/annonce-detail-app-bar'
import type { Annonce, Media, Paroisse } from '../../../../payload-types'
import { buildPageMetadata } from '../../../../lib/seo/build-page-metadata'
import { buildArticle } from '../../../../lib/seo/schema/build-article'
import { buildBreadcrumb } from '../../../../lib/seo/schema/build-breadcrumb'
import { JsonLd } from '../../../../components/seo/json-ld'
import { getEnv } from '../../../../lib/env'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export const revalidate = 3600
export const dynamicParams = true

const APP_URL = getEnv().NEXT_PUBLIC_SITE_URL

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const data = await getAnnonceBySlug(slug)

  if (!data) {
    return { title: 'Annonce introuvable — Paroisses Nîmes Sud-Ouest' }
  }

  const { annonce } = data
  const photo = typeof annonce.photo !== 'number' ? annonce.photo : null
  const ogImage = photo?.url ?? `${APP_URL}/og/annonce?slug=${encodeURIComponent(slug)}`

  return buildPageMetadata({
    title: `${annonce.titre} — Paroisses Nîmes Sud-Ouest`,
    description: annonce.extrait ?? null,
    canonical: `/annonces/${slug}`,
    image: ogImage,
    imageAlt: annonce.titre,
    type: 'article',
    publishedAt: annonce.publishedAt ?? null,
    author: "L'équipe paroissiale",
    section: annonce.categorie,
    siteName: 'Paroisses Nîmes Sud-Ouest',
    locale: 'fr_FR',
  })
}

function resolveParoisse(p: Annonce['paroisse']): Paroisse | null {
  if (!p || typeof p === 'number') return null
  return p
}

function resolveMedia(m: Annonce['photo']): Media | null {
  if (!m || typeof m === 'number') return null
  return m
}

const CATEGORIE_LABELS: Record<string, string> = {
  annonce: 'Annonce',
  evenement: 'Événement',
  besoin: "Besoin d'aide",
  offre: 'Offre de service',
  urgence: 'Urgence',
}

// Initiales d'un nom pour l'avatar canvas
function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

// Couleur déterministe de l'avatar à partir du hash du nom
function getAvatarColor(name: string): string {
  const palette = [
    'var(--p-bethleem)',
    'var(--p-nde)',
    'var(--p-caissargues)',
    'var(--p-stpierre)',
    'var(--p-stcesaire)',
    'var(--c-tertiary)',
  ]
  const hash = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  return palette[hash % palette.length] ?? 'var(--c-secondary)'
}

export default async function AnnonceDetailPage({ params }: Props) {
  const { slug } = await params
  const data = await getAnnonceBySlug(slug)

  if (!data) notFound()

  const { annonce, autresAnnonces } = data
  const paroisse = resolveParoisse(annonce.paroisse)
  const photo = resolveMedia(annonce.photo)

  // RGPD : profil.public non implémenté avant story 6.x — fallback systématique
  const nomAffiche = "L'équipe paroissiale"

  const canonicalUrl = `${APP_URL}/annonces/${slug}`
  const paroisseSlug = paroisse?.slug ?? ''
  const paroisseColor = paroisse?.couleur ?? 'var(--c-secondary)'

  const articleLd = buildArticle({
    headline: annonce.titre,
    description: annonce.extrait ?? null,
    datePublished: annonce.publishedAt ?? annonce.createdAt,
    dateModified: annonce.updatedAt,
    author: { name: "L'équipe paroissiale" },
    publisher: { name: 'Paroisses Nîmes Sud-Ouest', logo: `${APP_URL}/og/default.png` },
    image: photo?.url ?? null,
    mainEntityOfPage: canonicalUrl,
  })

  const breadcrumbLd = buildBreadcrumb([
    { name: 'Accueil', item: APP_URL },
    { name: 'Annonces', item: `${APP_URL}/annonces` },
    { name: annonce.titre, item: canonicalUrl },
  ])

  // Validation lienExterne : https:// only
  const lienExterne =
    annonce.lienExterne != null && /^https:\/\//i.test(annonce.lienExterne)
      ? annonce.lienExterne
      : null

  const dateLabel = annonce.publishedAt
    ? format(new Date(annonce.publishedAt), 'd MMMM', { locale: fr })
    : null

  const categorieLabel = CATEGORIE_LABELS[annonce.categorie] ?? annonce.categorie
  const avatarColor = getAvatarColor(nomAffiche)
  const initials = getInitials(nomAffiche)

  return (
    <>
      <JsonLd data={articleLd} />
      <JsonLd data={breadcrumbLd} />

      {/* AppBar canvas : titre vide + bouton share à droite + back à gauche */}
      <AnnonceDetailAppBar
        url={canonicalUrl}
        title={annonce.titre}
        text={annonce.extrait ?? annonce.titre}
      />

      <div style={{ paddingBottom: 90 }}>
        {/* Image hero 200px */}
        {photo?.url ? (
          <div style={{ padding: '0 16px 4px' }}>
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: 200,
                borderRadius: 'var(--r-4)',
                overflow: 'hidden',
              }}
            >
              <Image
                src={photo.url}
                alt={photo.alt}
                fill
                priority
                style={{ objectFit: 'cover' }}
                sizes="(max-width: 600px) 100vw, 768px"
              />
            </div>
          </div>
        ) : null}

        {/* Padding 14 20 0 — meta, titre, auteur */}
        <div style={{ padding: '14px 20px 0' }}>
          {/* Row dot paroisse + meta */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: paroisseColor,
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
              {[paroisse?.nom, dateLabel, categorieLabel].filter(Boolean).join(' · ')}
            </span>
          </div>

          {/* Display 24 titre */}
          <h1
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 24,
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: 'var(--c-text)',
              margin: 0,
            }}
          >
            {annonce.titre}
          </h1>

          {/* Row auteur : Avatar 28 + nom + rôle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: avatarColor,
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: 0.4,
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              {initials}
            </div>
            <div style={{ fontSize: 12.5 }}>
              <span style={{ fontWeight: 600, color: 'var(--c-text)' }}>{nomAffiche}</span>
              <span style={{ color: 'var(--c-text-muted)' }}> · équipe paroissiale</span>
            </div>
          </div>
        </div>

        {/* Corps article Lexical — padding 20 20 0, fontSize 15, lineHeight 1.6 */}
        <div
          style={{
            padding: '20px 20px 0',
            fontSize: 15,
            lineHeight: 1.6,
            color: 'var(--c-text)',
          }}
        >
          <LexicalContent data={annonce.contenu} />
        </div>

        {/* CTA lien externe */}
        {lienExterne ? (
          <div style={{ padding: '16px 20px 0' }}>
            <a
              href={lienExterne}
              target="_blank"
              rel="noopener noreferrer nofollow"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 20px',
                borderRadius: 'var(--r-3)',
                background: 'var(--c-secondary)',
                color: '#fff',
                fontSize: 14,
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              En savoir plus
              <svg
                aria-hidden="true"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </a>
          </div>
        ) : null}

        {/* Réactions — section canvas */}
        <div style={{ padding: '20px 20px 0' }}>
          <ReactionsSection annonceId={annonce.id} paroisseSlug={paroisseSlug} />
        </div>

        {/* Signalement */}
        <div style={{ padding: '12px 20px 0', display: 'flex', justifyContent: 'flex-end' }}>
          <SignalementWrapper
            targetId={String(annonce.id)}
            targetType="annonce"
            auteurId={typeof annonce.auteur === 'object' ? annonce.auteur?.id : annonce.auteur}
          />
        </div>

        {/* Commentaires — section canvas */}
        <div style={{ padding: '8px 20px 0' }}>
          <CommentsSection annonceId={annonce.id} annonceSlug={slug} paroisseSlug={paroisseSlug} />
        </div>

        {/* Autres annonces de cette paroisse */}
        {autresAnnonces.length > 0 ? (
          <section
            aria-label={`Autres annonces${paroisse ? ` de ${paroisse.nom}` : ''}`}
            style={{ padding: '24px 16px 0' }}
          >
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 18,
                fontWeight: 600,
                marginBottom: 12,
                color: 'var(--c-text)',
              }}
            >
              {paroisse ? `Autres annonces de ${paroisse.nom}` : 'Autres annonces'}
            </div>
            {autresAnnonces.map((a) => (
              <AnnonceCard key={a.id} annonce={a} showParoisse={false} />
            ))}
            {paroisseSlug ? (
              <div style={{ marginTop: 8 }}>
                <Link
                  href={`/annonces?paroisse=${paroisseSlug}`}
                  style={{ fontSize: 13, color: 'var(--c-secondary)', fontWeight: 500 }}
                >
                  Voir toutes les annonces de {paroisse?.nom ?? 'cette paroisse'} →
                </Link>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
    </>
  )
}
