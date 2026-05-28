import type { Metadata } from 'next'
import Link from 'next/link'
import { getAllHomelies } from '../../../lib/data/get-homelies'
import { getAllParoisses } from '../../../lib/data/get-paroisses'
import { IconChevLeft } from '../../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Homélies — Paroisses Nîmes Sud-Ouest',
  description: 'Retrouvez toutes les homélies des prêtres des paroisses de Nîmes Sud-Ouest.',
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

export default async function HomeliesPage() {
  const [homelies, paroisses] = await Promise.all([
    getAllHomelies().catch(() => []),
    getAllParoisses().catch(() => []),
  ])
  const paroisseById = new Map(paroisses.map((p) => [p.id, p]))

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
          href="/prier"
          aria-label="Retour à Prier"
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
        <span className="micro">Prier · Homélies</span>
      </div>

      <h1 className="par-section-title" style={{ marginTop: 4 }}>
        Homélies
      </h1>

      <div className="par-section">
        {homelies.length === 0 ? (
          <div className="par-empty">Aucune homélie publiée pour l&apos;instant.</div>
        ) : (
          <div className="par-list">
            {homelies.map((h) => {
              const par = h.paroisseId ? paroisseById.get(h.paroisseId) : null
              const couleur = par?.couleur ?? 'var(--c-primary)'
              return (
                <Link key={h.id} href={`/prier/homelies/${h.slug}`} className="par-card">
                  <div className="meta" style={{ color: couleur }}>
                    {par?.nomCourt ?? par?.nom ?? 'Ensemble paroissial'}
                    {' · '}
                    {formatDate(h.date)}
                  </div>
                  <div className="title">{h.titre}</div>
                  <div className="excerpt" style={{ marginTop: 4 }}>
                    Par {h.pretre}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
