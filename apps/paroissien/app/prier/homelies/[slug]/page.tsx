import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getHomelieBySlug } from '../../../../lib/data/get-homelies'
import { getAllParoisses } from '../../../../lib/data/get-paroisses'
import { LexicalContent } from '../../../../components/lexical/lexical-content'
import { IconChevLeft } from '../../../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

function initials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0] ?? '')
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const h = await getHomelieBySlug(slug).catch(() => null)
  if (!h) return { title: 'Homélie introuvable' }
  return {
    title: `${h.titre} — ${h.pretre}`,
    description: `Homélie prononcée par ${h.pretre} le ${formatDate(h.date)}.`,
  }
}

export default async function HomelieDetailPage({ params }: Props) {
  const { slug } = await params
  const [h, paroisses] = await Promise.all([
    getHomelieBySlug(slug).catch(() => null),
    getAllParoisses().catch(() => []),
  ])
  if (!h) notFound()

  const par = h.paroisseId ? paroisses.find((p) => p.id === h.paroisseId) : null
  const couleur = par?.couleur ?? 'var(--c-primary)'

  return (
    <div className="par-page">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '8px 0 6px',
        }}
      >
        <Link
          href="/prier/homelies"
          aria-label="Retour aux homélies"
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
        <span className="micro">Prier · Homélie</span>
      </div>

      <article style={{ padding: '0 4px' }}>
        <div className="micro" style={{ color: couleur, marginBottom: 2 }}>
          {par?.nomCourt ?? par?.nom ?? 'Ensemble paroissial'} ·{' '}
          <span style={{ textTransform: 'capitalize' }}>{formatDate(h.date)}</span>
        </div>
        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 26,
            fontWeight: 600,
            fontStyle: 'italic',
            lineHeight: 1.15,
            letterSpacing: '-0.02em',
            margin: '8px 0 16px',
            color: 'var(--c-text)',
          }}
        >
          {h.titre}
        </h1>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <div
            aria-hidden="true"
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: 'var(--c-secondary)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              fontSize: 14,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {initials(h.pretre)}
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{h.pretre}</div>
            <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>Curé</div>
          </div>
        </div>

        {h.audioUrl ? (
          <div style={{ marginBottom: 18 }}>
            <audio
              controls
              src={h.audioUrl}
              style={{
                width: '100%',
                borderRadius: 8,
              }}
            />
          </div>
        ) : null}

        {h.transcript ? (
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 15,
              lineHeight: 1.7,
              color: 'var(--c-text)',
            }}
          >
            <LexicalContent data={h.transcript} />
          </div>
        ) : (
          <p
            style={{
              fontSize: 13,
              color: 'var(--c-text-muted)',
              fontStyle: 'italic',
              textAlign: 'center',
              padding: '24px 0',
            }}
          >
            Aucune transcription disponible pour cette homélie.
          </p>
        )}
      </article>
    </div>
  )
}
