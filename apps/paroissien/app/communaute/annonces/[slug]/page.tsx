import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getAnnonceBySlug } from '../../../../lib/data/get-annonces'
import { getAllParoisses } from '../../../../lib/data/get-paroisses'
import { LexicalContent } from '../../../../components/lexical/lexical-content'
import { IconChevLeft } from '../../../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

function formatDate(iso: string | null): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const a = await getAnnonceBySlug(slug).catch(() => null)
  if (!a) return { title: 'Annonce introuvable' }
  return {
    title: a.titre,
    description: a.extrait ?? undefined,
  }
}

export default async function AnnonceDetailPage({ params }: Props) {
  const { slug } = await params
  const [a, paroisses] = await Promise.all([
    getAnnonceBySlug(slug).catch(() => null),
    getAllParoisses().catch(() => []),
  ])
  if (!a) notFound()

  const par = a.paroisseId ? paroisses.find((p) => p.id === a.paroisseId) : null
  const couleur = par?.couleur ?? 'var(--c-primary)'

  return (
    <div className="par-page">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 0 6px' }}>
        <Link
          href="/communaute/annonces"
          aria-label="Retour aux annonces"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            color: 'var(--c-text-muted)',
            textDecoration: 'none',
            padding: 4,
            marginLeft: -4,
          }}
        >
          <IconChevLeft size={20} />
        </Link>
        <span className="micro">Communauté · Annonce</span>
      </div>

      <article style={{ padding: '0 4px' }}>
        <div className="micro" style={{ color: couleur, marginBottom: 2 }}>
          {par?.nomCourt ?? par?.nom ?? 'Ensemble paroissial'} ·{' '}
          {formatDate(a.publishedAt ?? a.updatedAt)}
        </div>
        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 24,
            fontWeight: 600,
            lineHeight: 1.15,
            letterSpacing: '-0.02em',
            margin: '8px 0 12px',
            color: 'var(--c-text)',
          }}
        >
          {a.titre}
        </h1>

        {a.photoUrl ? (
          <div style={{ marginBottom: 16, borderRadius: 'var(--r-4)', overflow: 'hidden' }}>
            {/* unoptimized for CF Workers free — pas de loader image runtime */}
            <Image
              src={a.photoUrl}
              alt={a.titre}
              width={800}
              height={500}
              style={{ width: '100%', height: 'auto', display: 'block' }}
              unoptimized
            />
          </div>
        ) : null}

        {a.extrait ? (
          <p
            style={{
              fontSize: 15,
              color: 'var(--c-text-secondary)',
              lineHeight: 1.6,
              marginBottom: 16,
              fontStyle: 'italic',
            }}
          >
            {a.extrait}
          </p>
        ) : null}

        {a.contenu ? (
          <div style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--c-text)' }}>
            <LexicalContent data={a.contenu} />
          </div>
        ) : null}

        {a.lienExterne ? (
          <a
            href={a.lienExterne}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-block"
            style={{ marginTop: 16 }}
          >
            En savoir plus
          </a>
        ) : null}
      </article>
    </div>
  )
}
