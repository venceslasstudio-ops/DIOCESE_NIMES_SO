import type { Metadata } from 'next'
import Link from 'next/link'
import { getAllDeces } from '../../../lib/data/get-deces'
import { getAllParoisses } from '../../../lib/data/get-paroisses'
import { IconChevLeft } from '../../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Décès — Nîmes Sud-Ouest',
  description: 'Confions à la prière les défunts des paroisses de Nîmes Sud-Ouest.',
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

export default async function DecesPage() {
  const [deces, paroisses] = await Promise.all([
    getAllDeces().catch(() => []),
    getAllParoisses().catch(() => []),
  ])
  const paroisseById = new Map(paroisses.map((p) => [p.id, p]))

  return (
    <div className="par-page">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 0 6px' }}>
        <Link
          href="/vie-paroisse"
          aria-label="Retour à la vie de paroisse"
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
        <span className="micro">Vie de paroisse · Décès</span>
      </div>

      <h1 className="par-section-title" style={{ marginTop: 4 }}>
        Confions-les à la prière
      </h1>
      <p style={{ padding: '0 16px 16px', fontSize: 14, color: 'var(--c-text-muted)' }}>
        « Heureux les morts qui meurent dans le Seigneur. » (Ap 14, 13)
      </p>

      <div className="par-section">
        {deces.length === 0 ? (
          <div className="par-empty">
            Aucun décès récemment annoncé. Les familles concernées peuvent contacter leur paroisse
            pour publier un avis.
          </div>
        ) : (
          <div className="par-list">
            {deces.map((d) => {
              const par = d.paroisseId ? paroisseById.get(d.paroisseId) : null
              return (
                <article
                  key={d.id}
                  className="par-card"
                  style={{ borderLeftWidth: 3, borderLeftColor: 'var(--c-violet)' }}
                >
                  <div className="meta" style={{ color: 'var(--c-violet)' }}>
                    {par?.nomCourt ?? par?.nom ?? 'Ensemble paroissial'}
                  </div>
                  <div className="title">{d.nomPrincipal ?? '—'}</div>
                  {d.dateEvenement ? (
                    <div
                      style={{
                        fontSize: 13,
                        color: 'var(--c-text-muted)',
                        marginTop: 4,
                      }}
                    >
                      {formatDate(d.dateEvenement)}
                    </div>
                  ) : null}
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
