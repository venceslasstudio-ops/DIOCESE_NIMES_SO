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
import { I } from '../../../../../components/design-system/primitives'
import type { Paroisse, PetitesAnnonce } from '../../../../../payload-types'

export const revalidate = 60
export const dynamicParams = true

import { getEnv } from '../../../../../lib/env'
import { paroisseColor } from '../../../../../lib/paroisses/colors'

export const dynamic = 'force-dynamic'
const APP_URL = getEnv().NEXT_PUBLIC_SITE_URL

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
    typeof annonce.auteur === 'object' ? String(annonce.auteur.id) : String(annonce.auteur)
  const isAuteur = user && auteurId === String(user.id)

  const imageUrl =
    typeof annonce.image === 'string' && annonce.image.length > 0 ? annonce.image : null
  const paroisse = resolveParoisse(annonce.paroisse)
  const categorieLabel = CATEGORIE_LABELS[annonce.categorie] ?? annonce.categorie
  const catColor = CATEGORIE_COLORS[annonce.categorie] ?? 'var(--c-text-muted)'

  const prixLabel =
    annonce.prix === 0 ? 'Gratuit' : annonce.prix != null ? `${String(annonce.prix)} €` : null

  return (
    <div style={{ background: 'var(--c-bg)', minHeight: '100%' }}>
      <PlausiblePetiteAnnonceView slug={slug} categorie={annonce.categorie} />

      {/* AppBar */}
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
          href="/communaute/annonces"
          aria-label="Retour aux petites annonces"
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
            textDecoration: 'none',
          }}
        >
          <I.arrowLeft size={22} />
        </Link>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 16,
              fontWeight: 600,
              lineHeight: 1.2,
              color: 'var(--c-text)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            Petite annonce
          </div>
        </div>
      </div>

      <article style={{ padding: '0 16px 96px' }}>
        {/* Image */}
        {imageUrl ? (
          <div
            style={{
              position: 'relative',
              width: '100%',
              borderRadius: 'var(--r-4)',
              overflow: 'hidden',
              marginBottom: 18,
              aspectRatio: '4/3',
            }}
          >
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

        {/* Badges */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          <span
            style={{
              background: `color-mix(in srgb, ${catColor} 14%, transparent)`,
              color: catColor,
              padding: '2px 8px',
              borderRadius: 'var(--r-pill)',
              fontSize: 11,
              fontWeight: 600,
              textTransform: 'uppercase' as const,
              letterSpacing: 0.04,
            }}
          >
            {categorieLabel}
          </span>
          {paroisse ? (
            <span
              style={{
                background: paroisse.couleur
                  ? `color-mix(in srgb, ${paroisse.couleur} 14%, transparent)`
                  : 'var(--c-neutral-100)',
                color: paroisseColor(paroisse.slug) ?? 'var(--c-text-muted)',
                padding: '2px 8px',
                borderRadius: 'var(--r-pill)',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              {paroisse.nom}
            </span>
          ) : null}
        </div>

        {/* Title */}
        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 26,
            fontWeight: 600,
            lineHeight: 1.2,
            color: 'var(--c-text)',
            margin: '0 0 8px',
          }}
        >
          {annonce.titre}
        </h1>

        {/* Prix + date */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            marginBottom: 18,
            flexWrap: 'wrap',
          }}
        >
          {prixLabel ? (
            <span
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: 'var(--c-text)',
              }}
            >
              {prixLabel}
            </span>
          ) : null}
          {annonce.datePublication ? (
            <span style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
              Publiée le {new Date(annonce.datePublication).toLocaleDateString('fr-FR')}
            </span>
          ) : null}
        </div>

        {/* Description */}
        <div
          style={{
            background: 'var(--c-surface)',
            borderRadius: 'var(--r-3)',
            border: '1px solid var(--c-border)',
            boxShadow: 'var(--sh-1)',
            padding: 14,
            marginBottom: 14,
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 600,
              textTransform: 'uppercase' as const,
              letterSpacing: 0.08,
              color: 'var(--c-text-muted)',
              marginBottom: 8,
            }}
          >
            Description
          </div>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.65,
              color: 'var(--c-text-secondary)',
              whiteSpace: 'pre-wrap',
              margin: 0,
            }}
          >
            {annonce.description}
          </p>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {user && !isAuteur ? <ContactButton petiteAnnonceId={String(annonce.id)} /> : null}

          {user && !isAuteur ? <SignalerButton petiteAnnonceId={String(annonce.id)} /> : null}

          {isAuteur ? (
            <>
              <Link
                href={`/communaute/annonces/${slug}/modifier`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '13px 0',
                  borderRadius: 'var(--r-3)',
                  border: '1px solid var(--c-border)',
                  background: 'var(--c-surface)',
                  color: 'var(--c-text)',
                  fontSize: 14,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                <I.gear size={16} />
                Modifier mon annonce
              </Link>
              <form
                action={async () => {
                  'use server'
                  await retirerPetiteAnnonce({ id: annonce.id })
                }}
              >
                <button
                  type="submit"
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    padding: '13px 0',
                    borderRadius: 'var(--r-3)',
                    border: '1px solid color-mix(in srgb, var(--c-rouge) 30%, transparent)',
                    background: 'var(--c-rouge-soft)',
                    color: 'var(--c-rouge)',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <I.close size={16} />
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
