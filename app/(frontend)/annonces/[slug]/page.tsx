import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Script from 'next/script'

import { getAnnonceBySlug, getPublishedAnnonceSlugs } from '../../../../lib/annonces/get-annonce'
import { ShareButton } from '../../../../components/annonces/share-button'
import { AnnonceDetailHeader } from '../../../../components/annonces/annonce-detail-header'
import { ReactionsSection } from '../../../../components/annonces/reactions-section'
import { CommentsSection } from '../../../../components/annonces/comments-section'
import { SignalementWrapper } from '../../../../components/moderation/signalement-wrapper'
import { AnnonceCard } from '../../../../components/feed/annonce-card'
import { LexicalContent } from '../../../../components/annonces/lexical-content'
import type { Annonce, Media, Paroisse } from '../../../../payload-types'

export const revalidate = 3600
export const dynamicParams = true

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://nimes-sud.catholique.fr'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  try {
    const slugs = await getPublishedAnnonceSlugs()
    return slugs.map((slug) => ({ slug }))
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const data = await getAnnonceBySlug(slug)

  if (!data) {
    return { title: 'Annonce introuvable — Paroisses Nîmes Sud-Ouest' }
  }

  const { annonce } = data
  const titre = annonce.titre
  const description = annonce.extrait ?? undefined

  const photo = typeof annonce.photo !== 'number' ? annonce.photo : null
  const ogImage = photo?.url ?? `${APP_URL}/og/annonce?slug=${encodeURIComponent(slug)}`

  return {
    title: `${titre} — Paroisses Nîmes Sud-Ouest`,
    description,
    alternates: {
      canonical: `${APP_URL}/annonces/${slug}`,
    },
    openGraph: {
      type: 'article',
      title: titre,
      description,
      url: `${APP_URL}/annonces/${slug}`,
      publishedTime: annonce.publishedAt ?? undefined,
      images: [{ url: ogImage, width: 1200, height: 630, alt: titre }],
      siteName: 'Paroisses Nîmes Sud-Ouest',
    },
    twitter: {
      card: 'summary_large_image',
      title: titre,
      description,
      images: [ogImage],
    },
  }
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

  // JSON-LD BreadcrumbList
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Accueil',
        item: APP_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Annonces',
        item: `${APP_URL}/annonces`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: annonce.titre.length > 60 ? `${annonce.titre.slice(0, 60)}…` : annonce.titre,
        item: canonicalUrl,
      },
    ],
  }

  // Validation lienExterne : https:// only (déjà validé par Payload regex, double-check serveur)
  const lienExterne =
    annonce.lienExterne != null && /^https:\/\//i.test(annonce.lienExterne)
      ? annonce.lienExterne
      : null

  return (
    <>
      <Script
        id="breadcrumb-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="mx-auto max-w-3xl px-4 py-6">
        {/* Breadcrumb */}
        <nav aria-label="Fil d'Ariane" className="text-muted-foreground mb-4 text-sm">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-foreground transition-colors">
                Accueil
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/annonces" className="hover:text-foreground transition-colors">
                Annonces
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-foreground max-w-[200px] truncate font-medium" aria-current="page">
              {annonce.titre.length > 40 ? `${annonce.titre.slice(0, 40)}…` : annonce.titre}
            </li>
          </ol>
        </nav>

        {/* Bouton retour */}
        <div className="mb-6">
          <Link
            href={paroisseSlug ? `/annonces?paroisse=${paroisseSlug}` : '/annonces'}
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
          >
            <span aria-hidden="true">←</span>
            Retour aux annonces
          </Link>
        </div>

        {/* Header annonce */}
        <AnnonceDetailHeader
          titre={annonce.titre}
          categorie={annonce.categorie}
          categorieLabel={CATEGORIE_LABELS[annonce.categorie] ?? annonce.categorie}
          paroisse={paroisse}
          publishedAt={annonce.publishedAt ?? null}
          nomAuteur={nomAffiche}
          photo={photo}
        />

        {/* CTA lien externe (AC#10) */}
        {lienExterne ? (
          <div className="my-6">
            <a
              href={lienExterne}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="bg-primary text-primary-foreground focus-visible:outline-primary inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold shadow transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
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

        {/* Contenu Lexical */}
        <LexicalContent data={annonce.contenu} />

        {/* Boutons d'action : partage et signalement */}
        <div className="border-border mt-8 flex items-center justify-between border-t border-b py-4">
          <SignalementWrapper
            targetId={String(annonce.id)}
            targetType="annonce"
            auteurId={typeof annonce.auteur === 'object' ? annonce.auteur?.id : annonce.auteur}
          />
          <ShareButton
            url={canonicalUrl}
            title={annonce.titre}
            text={annonce.extrait ?? annonce.titre}
          />
        </div>

        {/* Réactions et commentaires */}
        <ReactionsSection annonceId={annonce.id} paroisseSlug={paroisseSlug} />
        <CommentsSection annonceId={annonce.id} annonceSlug={slug} paroisseSlug={paroisseSlug} />

        {/* Autres annonces de cette paroisse */}
        {autresAnnonces.length > 0 ? (
          <section
            aria-label={`Autres annonces${paroisse ? ` de ${paroisse.nom}` : ''}`}
            className="border-border mt-12 border-t pt-8"
          >
            <h2 className="font-display mb-4 text-xl font-semibold">
              {paroisse ? `Autres annonces de ${paroisse.nom}` : 'Autres annonces'}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {autresAnnonces.map((a) => (
                <AnnonceCard key={a.id} annonce={a} showParoisse={false} />
              ))}
            </div>
            {paroisseSlug ? (
              <div className="mt-4">
                <Link
                  href={`/annonces?paroisse=${paroisseSlug}`}
                  className="text-primary text-sm font-medium hover:underline"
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
