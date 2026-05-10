import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import Script from 'next/script'

import { getGroupeBySlug } from '../../../../../lib/groupes/get-groupe'
import { getCurrentUser } from '../../../../../lib/auth/getCurrentUser'
import { LexicalContent } from '../../../../../components/annonces/lexical-content'
import { getPayload } from '../../../../../lib/payload/getPayloadHMR'
import { RejoindreButton } from '../../../../../components/communaute/groupes/rejoindre-button'
import type { Groupe, Media, Paroisse } from '../../../../../payload-types'

export const revalidate = 3600
export const dynamicParams = true

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://nimes-sud.catholique.fr'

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
  const ogImage = image?.url ?? `${APP_URL}/og/default.png`

  return {
    title: `${groupe.nom} — Groupes & Mouvements`,
    description: `Découvrez ${groupe.nom}, un groupe de la paroisse ${paroisse?.nom ?? 'de Nîmes Sud-Ouest'}.`,
    alternates: {
      canonical: `${APP_URL}/communaute/groupes/${slug}`,
    },
    openGraph: {
      type: 'article',
      title: groupe.nom,
      description: `Groupe ${CATEGORIE_LABELS[groupe.categorieGroupe] ?? groupe.categorieGroupe} de la paroisse ${paroisse?.nom ?? ''}.`,
      url: `${APP_URL}/communaute/groupes/${slug}`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: groupe.nom }],
      siteName: 'Paroisses Nîmes Sud-Ouest',
    },
  }
}

export default async function GroupeDetailPage({ params }: Props) {
  const { slug } = await params
  const groupe = await getGroupeBySlug(slug)

  if (!groupe) notFound()

  const paroisse = resolveParoisse(groupe.paroisse)
  const image = resolveMedia(groupe.image)
  const currentUser = await getCurrentUser()
  const canSeeContact =
    currentUser &&
    ['utilisateur-verifie', 'contributeur', 'moderateur', 'pretre', 'super-admin'].includes(
      currentUser.role,
    )

  const hasEmail = !!groupe.responsable.email
  const canonicalUrl = `${APP_URL}/communaute/groupes/${slug}`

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
        name: 'Communauté',
        item: `${APP_URL}/communaute`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: 'Groupes & Mouvements',
        item: `${APP_URL}/communaute/groupes`,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: groupe.nom.length > 60 ? `${groupe.nom.slice(0, 60)}…` : groupe.nom,
        item: canonicalUrl,
      },
    ],
  }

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
              <Link href="/communaute/groupes" className="hover:text-foreground transition-colors">
                Groupes & Mouvements
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-foreground max-w-[200px] truncate font-medium" aria-current="page">
              {groupe.nom.length > 40 ? `${groupe.nom.slice(0, 40)}…` : groupe.nom}
            </li>
          </ol>
        </nav>

        {/* Header */}
        <header className="mb-6">
          {image?.url ? (
            <div className="relative mb-4 aspect-square w-full overflow-hidden rounded-xl">
              <Image
                src={image.url}
                alt={groupe.nom}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            </div>
          ) : null}

          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="bg-primary/10 text-primary inline-flex rounded-full px-3 py-1 text-sm font-medium">
              {CATEGORIE_LABELS[groupe.categorieGroupe] ?? groupe.categorieGroupe}
            </span>
            {paroisse ? (
              <span
                className="inline-flex rounded-full px-3 py-1 text-sm font-medium"
                style={{
                  backgroundColor: paroisse.couleur ? `${paroisse.couleur}20` : '#E5E7EB',
                  color: paroisse.couleur ?? '#374151',
                }}
              >
                {paroisse.nomCourt ?? paroisse.nom}
              </span>
            ) : null}
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {groupe.nom}
          </h1>
        </header>

        {/* Description */}
        {groupe.description ? (
          <section className="mb-8" aria-label="Description">
            <LexicalContent data={groupe.description} />
          </section>
        ) : null}

        {/* Responsable */}
        {groupe.responsable.nom ? (
          <section className="border-border mb-8 border-t pt-6" aria-label="Responsable">
            <h2 className="font-display mb-3 text-xl font-semibold">Responsable</h2>
            <div className="bg-card rounded-xl border p-4">
              <p className="text-foreground font-medium">{groupe.responsable.nom}</p>
              {canSeeContact ? (
                <div className="text-muted-foreground mt-2 space-y-1 text-sm">
                  {groupe.responsable.email ? (
                    <p>
                      <span className="font-medium">Email :</span>{' '}
                      <a
                        href={`mailto:${groupe.responsable.email}`}
                        className="text-primary underline hover:opacity-80"
                      >
                        {groupe.responsable.email}
                      </a>
                    </p>
                  ) : null}
                  {groupe.responsable.telephone ? (
                    <p>
                      <span className="font-medium">Téléphone :</span>{' '}
                      <a
                        href={`tel:${groupe.responsable.telephone}`}
                        className="text-primary underline hover:opacity-80"
                      >
                        {groupe.responsable.telephone}
                      </a>
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-muted-foreground mt-1 text-sm">
                  Connectez-vous pour voir les coordonnées complètes.
                </p>
              )}
            </div>
          </section>
        ) : null}

        {/* Documents */}
        {groupe.documents && groupe.documents.length > 0 ? (
          <section className="border-border mb-8 border-t pt-6" aria-label="Documents">
            <h2 className="font-display mb-3 text-xl font-semibold">Documents</h2>
            <ul className="space-y-2">
              {groupe.documents.map((doc, i) => {
                const fichier = typeof doc.fichier === 'number' ? null : doc.fichier
                const isPdf = fichier?.mimeType === 'application/pdf'
                const isImage = fichier?.mimeType?.startsWith('image/')
                return (
                  <li key={i} className="bg-card flex items-center gap-3 rounded-xl border p-3">
                    <div className="bg-muted flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                      {isPdf ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                          <line x1="16" y1="13" x2="8" y2="13" />
                          <line x1="16" y1="17" x2="8" y2="17" />
                        </svg>
                      ) : isImage ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-foreground truncate text-sm font-medium">{doc.titre}</p>
                      {fichier?.filename ? (
                        <p className="text-muted-foreground truncate text-xs">{fichier.filename}</p>
                      ) : null}
                    </div>
                    {fichier?.url ? (
                      <a
                        href={fichier.url}
                        download
                        className="bg-primary text-primary-foreground focus-visible:outline-primary shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        Télécharger
                      </a>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </section>
        ) : null}

        {/* Bouton Rejoindre */}
        {canSeeContact && hasEmail ? (
          <section className="border-border border-t pt-6">
            <RejoindreButton email={groupe.responsable.email ?? ''} slug={groupe.slug ?? ''} />
            <p className="text-muted-foreground mt-2 text-xs">
              Un email sera envoyé au responsable du groupe.
            </p>
          </section>
        ) : null}
      </div>
    </>
  )
}
