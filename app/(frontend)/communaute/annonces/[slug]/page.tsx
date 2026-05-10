import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

import { getPayload } from '../../../../../lib/payload/getPayloadHMR'
import { getCurrentUser } from '../../../../../lib/auth/getCurrentUser'
import { retirerPetiteAnnonce } from '../../../../../app/actions/retirer-petite-annonce'
import { ContactButton } from '../../../../../components/messagerie/contact-button'
import { SignalerButton } from '../../../../../components/communaute/signaler-button'
import { PlausiblePetiteAnnonceView } from '../../../../../components/communaute/annonces/plausible-tracker'
import type { Paroisse, PetitesAnnonce } from '../../../../../payload-types'

export const revalidate = 60
export const dynamicParams = true

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://nimes-sud.catholique.fr'

interface Props {
  params: Promise<{ slug: string }>
}

async function getPetiteAnnonceBySlug(slug: string): Promise<PetitesAnnonce | null> {
  const payload = await getPayload()
  const now = new Date().toISOString()

  const result = await payload.find({
    collection: 'petites-annonces',
    where: {
      and: [
        { slug: { equals: slug } },
        { statut: { equals: 'publiee' } },
        { dateExpiration: { greater_than_equal: now } },
      ],
    },
    limit: 1,
    depth: 1,
    overrideAccess: false,
  })

  return result.docs[0] ?? null
}

const CATEGORIE_LABELS: Record<string, string> = {
  don: 'Don',
  vente: 'Vente',
  recherche: 'Recherche',
  service: 'Service',
  covoiturage: 'Covoiturage',
  'colocation-temporaire': 'Colocation temporaire',
  'aide-bricolage': 'Aide bricolage',
  autre: 'Autre',
}

function resolveParoisse(paroisse: unknown): Paroisse | null {
  if (!paroisse || typeof paroisse === 'number') return null
  return paroisse as Paroisse
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const annonce = await getPetiteAnnonceBySlug(slug)
  if (!annonce) {
    return { title: 'Annonce introuvable — Paroisses Nîmes Sud-Ouest' }
  }

  return {
    title: `${annonce.titre} — Petites Annonces`,
    description: annonce.description,
    alternates: { canonical: `${APP_URL}/communaute/annonces/${slug}` },
  }
}

export default async function PetiteAnnonceDetailPage({ params }: Props) {
  const { slug } = await params
  const annonce = await getPetiteAnnonceBySlug(slug)
  if (!annonce) notFound()

  const user = await getCurrentUser()
  const auteurId =
    typeof annonce.auteur === 'object' && annonce.auteur != null
      ? String(annonce.auteur.id)
      : String(annonce.auteur)
  const isAuteur = user && auteurId === String(user.id)

  const imageUrl =
    annonce.image && typeof annonce.image === 'object' && 'url' in annonce.image
      ? (annonce.image.url ?? null)
      : null
  const paroisse = resolveParoisse(annonce.paroisse)
  const categorieLabel = CATEGORIE_LABELS[annonce.categorie] ?? annonce.categorie

  const prixLabel =
    annonce.prix === 0
      ? 'Gratuit'
      : annonce.prix != null
        ? `${String(annonce.prix)} €`
        : 'Prix à convenir'

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <PlausiblePetiteAnnonceView slug={slug} categorie={annonce.categorie} />
      <nav aria-label="Fil d'Ariane" className="text-muted-foreground mb-4 text-sm">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-foreground transition-colors">
              Accueil
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/communaute/annonces" className="hover:text-foreground transition-colors">
              Petites Annonces
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-foreground max-w-[200px] truncate font-medium" aria-current="page">
            {annonce.titre}
          </li>
        </ol>
      </nav>

      <div className="mb-6">
        <Link
          href="/communaute/annonces"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
        >
          <span aria-hidden="true">←</span>
          Retour aux petites annonces
        </Link>
      </div>

      <article>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            {categorieLabel}
          </span>
          {paroisse ? (
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium"
              style={
                paroisse.couleur
                  ? { backgroundColor: `${paroisse.couleur}20`, color: paroisse.couleur }
                  : undefined
              }
            >
              {paroisse.nom}
            </span>
          ) : null}
        </div>

        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {annonce.titre}
        </h1>

        <div className="text-muted-foreground mt-2 text-sm">
          <span className="font-medium text-foreground text-base">{prixLabel}</span>
          {annonce.datePublication ? (
            <span className="ml-3">
              Publiée le{' '}
              {new Date(annonce.datePublication).toLocaleDateString('fr-FR')}
            </span>
          ) : null}
        </div>

        {imageUrl ? (
          <div className="relative mt-6 aspect-video w-full overflow-hidden rounded-xl">
            <Image
              src={imageUrl}
              alt={annonce.titre}
              fill
              className="object-cover"
              priority
              sizes="(max-width: 768px) 100vw, 800px"
            />
          </div>
        ) : null}

        <div className="mt-6 whitespace-pre-wrap text-base leading-relaxed">
          {annonce.description}
        </div>

        <div className="border-border mt-8 flex flex-wrap items-center gap-3 border-t pt-6">
          {user && !isAuteur ? (
            <ContactButton petiteAnnonceId={String(annonce.id)} />
          ) : null}

          {user && !isAuteur ? (
            <SignalerButton petiteAnnonceId={String(annonce.id)} />
          ) : null}

          {isAuteur ? (
            <>
              <Link
                href={`/communaute/annonces/${slug}/modifier`}
                className="border-border bg-card text-card-foreground inline-flex items-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
              >
                Modifier
              </Link>
              <form
                action={async () => {
                  'use server'
                  await retirerPetiteAnnonce({ id: annonce.id })
                }}
              >
                <button
                  type="submit"
                  className="border-border bg-card text-destructive inline-flex items-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-destructive/10"
                >
                  Retirer mon annonce
                </button>
              </form>
            </>
          ) : null}
        </div>
      </article>
    </div>
  )
}
